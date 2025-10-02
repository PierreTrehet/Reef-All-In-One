import type { WalletActionResult, WalletAccount, WalletToken, SwapAllowanceRequirement, SwapQuote } from "@ra1o/types";
import { encodeFunctionData, parseUnits } from "viem";
import type { ReefSigner } from "@reef-chain/react-lib";
import { walletStore } from "../wallet/state";
import {
  ALL_POOLS_QUERY,
  FALLBACK_POOLS,
  REEFSWAP_ROUTER_ADDRESS,
  WRAPPED_REEF_ADDRESS,
  DEFAULT_SWAP_FEE_BPS,
  VERIFIED_CONTRACTS_QUERY,
  VERIFIED_CONTRACTS_SIMPLE_QUERY,
  TOKEN_REGISTRY_PAGE_SIZE,
} from "./constants";
import { DEFAULT_CHAIN_ID } from "../wallet/constants";
import type { SwapPool, SwapQuoteContext, SwapExecutionRequest, NativeWrapRequest, SwapEdge, TradeType } from "./types";
import { buildSwapQuote, computeAllowanceRequirement, resolveTokenAddress } from "./utils";

const ROUTER_ABI = [
  {
    type: "function",
    name: "swapExactTokensForTokens",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    type: "function",
    name: "swapTokensForExactTokens",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amountOut", type: "uint256" },
      { name: "amountInMax", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    type: "function",
    name: "swapExactREEFForTokens",
    stateMutability: "payable",
    inputs: [
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    type: "function",
    name: "swapTokensForExactREEF",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amountOut", type: "uint256" },
      { name: "amountInMax", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    type: "function",
    name: "swapExactTokensForREEF",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    type: "function",
    name: "swapREEFForExactTokens",
    stateMutability: "payable",
    inputs: [
      { name: "amountOut", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
] as const;

const ERC20_ABI = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "success", type: "bool" }],
  },
] as const;

const WRAPPED_REEF_ABI = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "payable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
] as const;

interface GraphqlPoolEntry {
  address?: string | null;
  decimals1?: number | null;
  decimals2?: number | null;
  reserved1?: string | null;
  reserved2?: string | null;
  symbol1?: string | null;
  symbol2?: string | null;
  token1?: string | null;
  token2?: string | null;
  name1?: string | null;
  name2?: string | null;
  iconUrl1?: string | null;
  iconUrl2?: string | null;
}

let cachedPools: SwapPool[] = FALLBACK_POOLS;
let lastFetch = 0;
const CACHE_TTL = 15_000;

const parseReserveValue = (value: string | null | undefined) => {
  if (!value) return 0n;
  try {
    const normalized = value.includes(".") ? value.replace(/\./g, "") : value;
    return BigInt(normalized);
  } catch (error) {
    console.warn("[swap] Failed to parse reserve value", value, error);
    return 0n;
  }
};

const normalizeGraphqlUrl = (value: string) => {
  if (value.startsWith("wss://")) return `https://${value.slice(6)}`;
  if (value.startsWith("ws://")) return `http://${value.slice(5)}`;
  return value;
};

const parseContractData = (value: unknown): Record<string, unknown> | undefined => {
  if (!value) return undefined;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch (error) {
      console.warn("[swap] Unable to parse contract data", error);
      return undefined;
    }
  }
  if (typeof value === "object") {
    return value as Record<string, unknown>;
  }
  return undefined;
};

const getRuntime = () => walletStore.getState().runtime;

const getSigner = (accountId: string): ReefSigner | undefined => {
  return getRuntime().signerMap[accountId];
};

interface NetworkInfo {
  id?: string;
  reefscanUrl?: string;
  graphqlExplorerUrl?: string;
}

const getNetworkInfo = (): NetworkInfo => {
  const network = getRuntime().network as unknown;
  if (network && typeof network === "object") {
    return network as NetworkInfo;
  }
  return {};
};

const toRegistryToken = (node: { id?: string | null; name?: string | null; type?: string | null; contractData?: unknown }): WalletToken | undefined => {
  const address = typeof node.id === "string" && node.id.length > 0 ? node.id : undefined;
  if (!address) return undefined;

  const contractData = parseContractData(node.contractData);
  const decimalsRaw = contractData?.decimals;
  const decimals = typeof decimalsRaw === "number" && Number.isFinite(decimalsRaw)
    ? decimalsRaw
    : Number.parseInt(String(decimalsRaw ?? 18), 10) || 18;

  const symbol = typeof contractData?.symbol === "string" && contractData.symbol.length > 0
    ? (contractData.symbol as string)
    : typeof node.name === "string" && node.name.length > 0
      ? (node.name as string)
      : `TOK-${address.slice(-4).toUpperCase()}`;

  const name = typeof contractData?.name === "string" && contractData.name.length > 0
    ? (contractData.name as string)
    : symbol;

  const iconUrl = typeof contractData?.iconUrl === "string" ? (contractData.iconUrl as string) : undefined;
  const verified = typeof contractData?.verified === "boolean"
    ? (contractData.verified as boolean)
    : node.type !== "other";

  return {
    id: address.toLowerCase(),
    symbol,
    name,
    decimals,
    chainId: DEFAULT_CHAIN_ID,
    address,
    iconUrl,
    tags: [],
    isNative: false,
    verified,
    imported: true,
    balance: "0",
  };
};

const toSwapPool = (entry: GraphqlPoolEntry): SwapPool | undefined => {
  const address = entry.address ?? undefined;
  const token1Address = entry.token1 ?? undefined;
  const token2Address = entry.token2 ?? undefined;
  if (!address || !token1Address || !token2Address) return undefined;
  const { id: detectedChainId } = getNetworkInfo();
  const chainId = typeof detectedChainId === "string" && detectedChainId.length > 0 ? detectedChainId : DEFAULT_CHAIN_ID;
  const tokenA = {
    id: token1Address.toLowerCase(),
    address: token1Address.toLowerCase(),
    symbol: entry.symbol1 ?? "",
    name: entry.name1 ?? entry.symbol1 ?? "",
    decimals: entry.decimals1 ?? 18,
    chainId,
    iconUrl: entry.iconUrl1 ?? undefined,
    tags: [] as string[],
    isNative: token1Address.toLowerCase() === WRAPPED_REEF_ADDRESS.toLowerCase(),
    verified: true,
  } as const;

  const tokenB = {
    id: token2Address.toLowerCase(),
    address: token2Address.toLowerCase(),
    symbol: entry.symbol2 ?? "",
    name: entry.name2 ?? entry.symbol2 ?? "",
    decimals: entry.decimals2 ?? 18,
    chainId,
    iconUrl: entry.iconUrl2 ?? undefined,
    tags: [] as string[],
    isNative: token2Address.toLowerCase() === WRAPPED_REEF_ADDRESS.toLowerCase(),
    verified: true,
  } as const;

  return {
    id: address,
    address,
    tokenA,
    tokenB,
    reserveA: parseReserveValue(entry.reserved1),
    reserveB: parseReserveValue(entry.reserved2),
    feeBps: DEFAULT_SWAP_FEE_BPS,
  };
};

const sendTransaction = async (
  signer: ReefSigner,
  request: Parameters<ReefSigner["signer"]["sendTransaction"]>[0],
): Promise<WalletActionResult> => {
  const from = request.from ?? (await signer.signer.getAddress());
  const tx = await signer.signer.sendTransaction({ ...request, from });
  let finalizedAt: Date | undefined;
  try {
    const receipt = await tx.wait();
    finalizedAt = receipt?.blockNumber ? new Date() : undefined;
    walletStore.getState().markSynced?.();
  } catch (error) {
    console.warn("[swap] Transaction wait failed", error);
    throw error;
  }
  return {
    hash: tx.hash,
    explorerUrl: (() => {
      const { reefscanUrl } = getNetworkInfo();
      if (typeof reefscanUrl !== "string" || reefscanUrl.length === 0) return undefined;
      try {
        const normalized = reefscanUrl.endsWith("/") ? reefscanUrl : `${reefscanUrl}/`;
        return new URL(`tx/${tx.hash}`, normalized).toString();
      } catch (error) {
        console.warn("[swap] Unable to build explorer url", error);
        return undefined;
      }
    })(),
    finalizedAt,
  };
};

export const fetchSwapPools = async (): Promise<SwapPool[]> => {
  const now = Date.now();
  if (now - lastFetch < CACHE_TTL && cachedPools.length > 0) {
    return cachedPools;
  }
  const { graphqlExplorerUrl } = getNetworkInfo();
  const endpoint = typeof graphqlExplorerUrl === "string" ? graphqlExplorerUrl : undefined;
  if (!endpoint) {
    return cachedPools;
  }

  try {
    const response = await fetch(normalizeGraphqlUrl(endpoint), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: ALL_POOLS_QUERY }),
    });

    if (!response.ok) {
      throw new Error(`Swap pools request failed with status ${response.status}`);
    }

    const payload = await response.json();
    const entries: GraphqlPoolEntry[] = payload?.data?.allPools ?? [];
    const mapped = entries
      .map(toSwapPool)
      .filter((pool): pool is SwapPool => Boolean(pool));

    if (mapped.length > 0) {
      cachedPools = mapped;
      lastFetch = now;
    }

    return cachedPools;
  } catch (error) {
    console.warn("[swap] Failed to fetch pools, using fallback", error);
    return cachedPools;
  }
};

export const getSwapQuote = async (context: SwapQuoteContext): Promise<SwapQuote | undefined> => {
  return buildSwapQuote(context);
};

interface VerifiedContractsResponse {
  data?: {
    verifiedContracts?: {
      edges?: Array<{ cursor?: string | null; node?: { id?: string | null; name?: string | null; type?: string | null; contractData?: unknown } | null }>;
      pageInfo?: { endCursor?: string | null; hasNextPage?: boolean | null };
    };
    totalTokens?: { totalCount?: number | null };
  };
  errors?: unknown;
}

export const fetchRegistryTokens = async (): Promise<WalletToken[]> => {
  const { graphqlExplorerUrl } = getNetworkInfo();
  if (typeof graphqlExplorerUrl !== "string" || graphqlExplorerUrl.length === 0) {
    return [];
  }

  const endpoint = normalizeGraphqlUrl(graphqlExplorerUrl);
  const collected: WalletToken[] = [];
  const seen = new Set<string>();

  const strategies = [
    {
      query: VERIFIED_CONTRACTS_QUERY,
      buildVariables: (page: number) => {
        const vars: Record<string, unknown> = {
          first: TOKEN_REGISTRY_PAGE_SIZE,
          where: { type_not_eq: "other" },
        };
        if (page > 0) {
          vars.after = String(page * TOKEN_REGISTRY_PAGE_SIZE);
        }
        return vars;
      },
      extract: (payload: VerifiedContractsResponse) =>
        payload.data?.verifiedContracts?.edges?.map((edge) => edge?.node).filter(Boolean) ?? [],
      hasNextPage: (payload: VerifiedContractsResponse, nodes: unknown[]) => {
        const pageInfo = payload.data?.verifiedContracts?.pageInfo;
        if (pageInfo && typeof pageInfo.hasNextPage === "boolean") {
          return pageInfo.hasNextPage;
        }
        return nodes.length === TOKEN_REGISTRY_PAGE_SIZE;
      },
    },
    {
      query: VERIFIED_CONTRACTS_SIMPLE_QUERY,
      buildVariables: (page: number) => ({
        limit: TOKEN_REGISTRY_PAGE_SIZE,
        offset: page * TOKEN_REGISTRY_PAGE_SIZE,
        where: { type_not_eq: "other" },
      }),
      extract: (payload: VerifiedContractsResponse) =>
        (payload.data?.verifiedContracts as Array<{ id?: string | null; name?: string | null; type?: string | null; contractData?: unknown }> | undefined) ?? [],
      hasNextPage: (_payload: VerifiedContractsResponse, nodes: unknown[]) => nodes.length === TOKEN_REGISTRY_PAGE_SIZE,
    },
    {
      query: VERIFIED_CONTRACTS_SIMPLE_QUERY,
      buildVariables: (page: number) => ({
        limit: TOKEN_REGISTRY_PAGE_SIZE,
        offset: page * TOKEN_REGISTRY_PAGE_SIZE,
      }),
      extract: (payload: VerifiedContractsResponse) =>
        (payload.data?.verifiedContracts as Array<{ id?: string | null; name?: string | null; type?: string | null; contractData?: unknown }> | undefined) ?? [],
      hasNextPage: (_payload: VerifiedContractsResponse, nodes: unknown[]) => nodes.length === TOKEN_REGISTRY_PAGE_SIZE,
    },
  ];

  const cleanVariables = (input: Record<string, unknown>) => {
    const output: Record<string, unknown> = {};
    Object.entries(input).forEach(([key, value]) => {
      if (value !== undefined) {
        output[key] = value;
      }
    });
    return output;
  };

  for (const strategy of strategies) {
    let page = 0;
    let hasNext = true;
    const maxPages = 25;

    while (hasNext && page < maxPages) {
      const variables = cleanVariables(strategy.buildVariables(page));

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            query: strategy.query,
            variables,
          }),
        });

        if (!response.ok) {
          throw new Error(`Registry request failed with status ${response.status}`);
        }

        const payload = (await response.json()) as VerifiedContractsResponse;
        const nodes = strategy.extract(payload) as Array<{ id?: string | null; name?: string | null; type?: string | null; contractData?: unknown }>;

        for (const node of nodes) {
          const token = toRegistryToken(node);
          if (!token) continue;
          if (seen.has(token.id)) continue;
          seen.add(token.id);
          collected.push(token);
        }

        hasNext = strategy.hasNextPage(payload, nodes);
      } catch (error) {
        console.warn("[swap] Registry token strategy failed", error);
        hasNext = false;
        break;
      }

      page += 1;
    }

    if (collected.length > 0) {
      break;
    }
  }

  return collected;
};

export const getSwapAllowanceRequirement = (
  account: WalletAccount | undefined,
  token: WalletToken | undefined,
  amount: string,
  tradeType: TradeType,
): SwapAllowanceRequirement | undefined => {
  if (!account || !token) return undefined;
  return computeAllowanceRequirement(
    { account, token, amount, tradeType },
    REEFSWAP_ROUTER_ADDRESS,
  );
};

export const approveSwapToken = async (
  account: WalletAccount,
  token: WalletToken,
  amount: string,
): Promise<WalletActionResult> => {
  const signer = getSigner(account.id);
  if (!signer) throw new Error("Wallet signer unavailable");
  const tokenAddress = resolveTokenAddress(token);
  if (!tokenAddress) throw new Error("Token address missing");
  const value = parseUnits(amount as `${string}`, token.decimals);
  const data = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: "approve",
    args: [REEFSWAP_ROUTER_ADDRESS as `0x${string}`, value],
  });
  return sendTransaction(signer, {
    to: tokenAddress as `0x${string}`,
    data,
    value: 0n,
  });
};

const buildPathFromRoute = (route: SwapEdge[]): `0x${string}`[] => {
  const path: string[] = [];
  route.forEach((edge, index) => {
    if (index === 0) {
      path.push(edge.tokenIn.address);
    }
    path.push(edge.tokenOut.address);
  });
  return path.map((value) => value as `0x${string}`);
};

const computeDeadline = (quote: SwapQuote) => {
  const expiresAt = quote.expiresAt instanceof Date ? quote.expiresAt : new Date(quote.expiresAt);
  const seconds = Math.floor(expiresAt.getTime() / 1000);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const safeDeadline = seconds > nowSeconds ? seconds : nowSeconds + 60;
  return BigInt(safeDeadline);
};

type SwapMethodName =
  | "swapExactTokensForTokens"
  | "swapTokensForExactTokens"
  | "swapExactREEFForTokens"
  | "swapTokensForExactREEF"
  | "swapExactTokensForREEF"
  | "swapREEFForExactTokens";

const selectMethod = (
  tradeType: TradeType,
  tokenIn: WalletToken,
  tokenOut: WalletToken,
): SwapMethodName => {
  const isInNative = Boolean(tokenIn.isNative);
  const isOutNative = Boolean(tokenOut.isNative);

  if (tradeType === "exactIn") {
    if (isInNative) return "swapExactREEFForTokens";
    if (isOutNative) return "swapExactTokensForREEF";
    return "swapExactTokensForTokens";
  }

  if (isOutNative) return "swapTokensForExactREEF";
  if (isInNative) return "swapREEFForExactTokens";
  return "swapTokensForExactTokens";
};

const computeSlippageValue = (amount: string, decimals: number, slippageBps: number, mode: TradeType) => {
  const raw = parseUnits(amount as `${string}`, decimals);
  if (slippageBps <= 0) return raw;
  const slippage = BigInt(slippageBps);
  if (mode === "exactIn") {
    const adjusted = (raw * (10_000n - slippage)) / 10_000n;
    return adjusted > 0n ? adjusted : 0n;
  }
  return (raw * (10_000n + slippage)) / 10_000n;
};

export const executeSwap = async (request: SwapExecutionRequest): Promise<WalletActionResult> => {
  const signer = getSigner(request.account.id);
  if (!signer) throw new Error("Wallet signer unavailable");
  const path = buildPathFromRoute(request.route);
  if (path.length < 2) throw new Error("Swap path incomplete");

  const deadline = computeDeadline(request.quote);
  const slippageBps = request.quote.slippageBps ?? 0;

  const tokenIn = request.tokenIn;
  const tokenOut = request.tokenOut;
  const method = selectMethod(request.tradeType, tokenIn, tokenOut);
  const rawRecipient = request.account.evmAddress ?? (request.account.address.startsWith("0x") ? request.account.address : undefined);
  if (!rawRecipient) {
    throw new Error("Account EVM address unavailable");
  }
  const recipient = rawRecipient as `0x${string}`;

  const amountInRaw = parseUnits(request.quote.amountIn as `${string}`, tokenIn.decimals);
  const amountOutRaw = parseUnits(request.quote.amountOut as `${string}`, tokenOut.decimals);

  let callData: string;
  let value: bigint = 0n;

  if (request.tradeType === "exactIn") {
    const minAmountOut = computeSlippageValue(request.quote.amountOut, tokenOut.decimals, slippageBps, "exactIn");
    if (tokenIn.isNative) {
      value = amountInRaw;
      callData = encodeFunctionData({
        abi: ROUTER_ABI,
        functionName: method,
        args: [minAmountOut, path, recipient, deadline],
      });
    } else if (tokenOut.isNative) {
      callData = encodeFunctionData({
        abi: ROUTER_ABI,
        functionName: method,
        args: [amountInRaw, minAmountOut, path, recipient, deadline],
      });
    } else {
      callData = encodeFunctionData({
        abi: ROUTER_ABI,
        functionName: method,
        args: [amountInRaw, minAmountOut, path, recipient, deadline],
      });
    }
  } else {
    const maxAmountIn = computeSlippageValue(request.quote.amountIn, tokenIn.decimals, slippageBps, "exactOut");
    if (tokenOut.isNative) {
      callData = encodeFunctionData({
        abi: ROUTER_ABI,
        functionName: method,
        args: [amountOutRaw, maxAmountIn, path, recipient, deadline],
      });
    } else if (tokenIn.isNative) {
      value = maxAmountIn;
      callData = encodeFunctionData({
        abi: ROUTER_ABI,
        functionName: method,
        args: [amountOutRaw, path, recipient, deadline],
      });
    } else {
      callData = encodeFunctionData({
        abi: ROUTER_ABI,
        functionName: method,
        args: [amountOutRaw, maxAmountIn, path, recipient, deadline],
      });
    }
  }

  const to = REEFSWAP_ROUTER_ADDRESS as `0x${string}`;

  return sendTransaction(signer, {
    to,
    data: callData as `0x${string}`,
    value,
  });
};

export const wrapNativeToken = async (request: NativeWrapRequest): Promise<WalletActionResult> => {
  const signer = getSigner(request.account.id);
  if (!signer) throw new Error("Wallet signer unavailable");
  const amountRaw = parseUnits(request.amount as `${string}`, 18);
  const functionName = request.direction === "wrap" ? "deposit" : "withdraw";
  const args = request.direction === "wrap" ? ([] as const) : ([amountRaw] as const);
  const value = request.direction === "wrap" ? amountRaw : 0n;
  const data = encodeFunctionData({ abi: WRAPPED_REEF_ABI, functionName, args });
  return sendTransaction(signer, {
    to: WRAPPED_REEF_ADDRESS as `0x${string}`,
    data,
    value,
  });
};
