import type {
  Allowance,
  Transaction,
  WalletAccount,
  WalletReceiveInfo,
  WalletToken,
  WalletActionResult,
} from "@ra1o/types";
import { DEFAULT_CHAIN_ID, FEATURED_TOKENS } from "./constants";
import { createMockReceiveInfo } from "./mock";
import { toEvm, toSs58 } from "./utils";
import { walletStore } from "./state";
import { api as reefApi } from "@reef-chain/react-lib";
import type { Token as ReefToken, ReefSigner, TokenWithAmount } from "@reef-chain/react-lib";
import { decodeAbiParameters, encodeFunctionData, formatUnits, parseUnits, isHex } from "viem";
import { firstValueFrom } from "rxjs";
import { filter, take, timeout as rxTimeout } from "rxjs/operators";

const isBrowser = typeof window !== "undefined";

const APPROVAL_TOPIC = "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925";
const MAX_FETCHED_APPROVAL_EVENTS = 200;
const ZERO = BigInt(0);
const HEX_ADDRESS_LENGTH = 42;
const REEF_ADDRESS_NOTE = "(ONLY for Reef chain!)";

const cleanAddressInput = (value: string) => {
  if (!value) return "";
  const trimmed = value.trim().replace(REEF_ADDRESS_NOTE, "");
  return trimmed.replace(/\s+/g, "");
};

const toChecksumHex = (value: string): `0x${string}` => {
  const lower = value.toLowerCase();
  return lower as `0x${string}`;
};

const isHexAddress = (value: string) => {
  if (!value) return false;
  if (!value.startsWith("0x")) return false;
  if (value.length !== HEX_ADDRESS_LENGTH) return false;
  return isHex(value, { strict: false });
};

const sanitizeAddress = (value?: string | null) => {
  if (!value) return undefined;
  return value.replace(REEF_ADDRESS_NOTE, "").trim();
};
const ERC20_ABI = [
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "recipient", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "success", type: "bool" }],
  },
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

const loadExtension = async () => {
  if (!isBrowser) return null;
  try {
    const mod = await import("@reef-chain/util-lib");
    return mod.extension;
  } catch (error) {
    console.warn("[wallet] Extension unavailable", error);
    return null;
  }
};

const mapExtensionAccount = (account: any): WalletAccount => {
  const ss58 = account.address;
  return {
    id: ss58,
    name: account.meta?.name,
    address: toSs58(ss58),
    evmAddress: toEvm(ss58),
    type: account.type === "ethereum" ? "evm" : "substrate",
    source: account.meta?.source,
    lastUpdatedAt: new Date(),
    balances: [],
  };
};

const toWalletToken = (
  token: ReefToken,
  priceLookup: Map<string, TokenWithAmount>,
): WalletToken | null => {
  try {
    const balance = formatUnits(BigInt(token.balance.toString()), token.decimals);
    const priceEntry = priceLookup.get(token.address.toLowerCase());
    const unitPrice = priceEntry?.price;
    const fiatValue = unitPrice ? Number(balance) * unitPrice : undefined;

    return {
      id: token.address,
      symbol: token.symbol,
      name: token.name,
      decimals: token.decimals,
      chainId: DEFAULT_CHAIN_ID,
      address: token.address,
      iconUrl: token.iconUrl ?? undefined,
      tags: Array.isArray((token as any).tags) ? (token as any).tags : [],
      isNative: token.symbol?.toUpperCase?.() === "REEF",
      verified: true,
      balance,
      fiatValue,
      imported: false,
    };
  } catch (error) {
    console.warn("[wallet] Failed to map token", token.address, error);
    return null;
  }
};

const buildPriceLookup = (entries?: TokenWithAmount[] | null) => {
  return (entries ?? []).reduce<Map<string, TokenWithAmount>>((acc, current) => {
    acc.set(current.address.toLowerCase(), current);
    return acc;
  }, new Map());
};

interface ReefTokenTransfer {
  from: string;
  to: string;
  inbound: boolean;
  timestamp: number;
  token: Partial<ReefToken> & { contractType?: string; balance?: unknown; decimals?: number };
  extrinsic: {
    id?: string;
    index?: number;
    blockId?: string;
    blockHeight?: number;
    hash?: string;
    eventIndex?: number;
  };
  url?: string;
  success: boolean;
  reefswapAction?: string;
  type: string;
}

const mapTransferType = (transfer: ReefTokenTransfer): Transaction["type"] => {
  if (transfer.reefswapAction === "Swap") return "swap";
  const base = transfer.type?.toLowerCase?.() ?? "";
  if (base.includes("stake")) return "stake";
  if (base.includes("bridge")) return "bridge";
  if (base.includes("swap")) return "swap";
  if (base.includes("transfer")) return "transfer";
  return "other";
};

const extractAmount = (transfer: ReefTokenTransfer): string | undefined => {
  const token = transfer.token as Partial<ReefToken> & { contractType?: string };
  if (token && typeof token.balance !== "undefined" && typeof token.decimals === "number") {
    try {
      return formatUnits(BigInt(token.balance.toString()), token.decimals);
    } catch (error) {
      console.warn("[wallet] Failed to format transfer amount", transfer, error);
    }
  }
  if (token?.contractType) {
    return "1";
  }
  return undefined;
};

const mapHistory = (transfers: ReefTokenTransfer[] | undefined): Transaction[] => {
  if (!transfers || transfers.length === 0) return [];
  return transfers.map((transfer) => {
    const createdAt = new Date(transfer.timestamp);
    const status = transfer.success ? "finalized" : "failed";
    const extrinsic = transfer.extrinsic ?? ({} as ReefTokenTransfer["extrinsic"]);
    const id = extrinsic?.id ?? `${extrinsic?.blockId ?? ""}-${extrinsic?.index ?? ""}-${extrinsic?.eventIndex ?? ""}`;

    return {
      id,
      hash: extrinsic?.hash ?? extrinsic?.blockId ?? id,
      extrinsicIndex: typeof extrinsic?.index === "number" ? String(extrinsic.index) : undefined,
      chainId: DEFAULT_CHAIN_ID,
      from: transfer.from,
      to: transfer.to,
      type: mapTransferType(transfer),
      status,
      amount: extractAmount(transfer),
      fee: undefined,
      createdAt,
      finalizedAt: status === "finalized" ? createdAt : undefined,
      memo: transfer.reefswapAction ?? undefined,
    } as Transaction;
  });
};

const safeFirstValue = async <T>(observable?: import("rxjs").Observable<T | null | undefined>): Promise<T | undefined> => {
  if (!observable) return undefined;
  try {
    return await firstValueFrom(
      observable.pipe(
        filter((value): value is T => value !== null && value !== undefined),
        take(1),
        rxTimeout({ first: 6_000 }),
      ),
    );
  } catch (error) {
    console.warn("[wallet] Failed to resolve observable", error);
    return undefined;
  }
};

const getRuntime = () => walletStore.getState().runtime;

const getRuntimeSigner = (accountId: string): ReefSigner | undefined => {
  return getRuntime().signerMap[accountId];
};

const normalizeGraphqlUrl = (value: string) => {
  if (value.startsWith("wss://")) return `https://${value.slice(6)}`;
  if (value.startsWith("ws://")) return `http://${value.slice(5)}`;
  return value;
};

const HISTORY_CONNECTION_QUERY = `
  query WalletHistory($owner: String!, $evm: String!, $limit: Int!, $cursor: String) {
    transfersConnection(
      orderBy: timestamp_DESC,
      first: $limit,
      after: $cursor,
      where: {
        OR: [
          { from: { id_eq: $owner } },
          { to: { id_eq: $owner } },
          { fromEvmAddress_eq: $evm },
          { toEvmAddress_eq: $evm }
        ]
      }
    ) {
      edges {
        cursor
        node {
          id
          amount
          timestamp
          success
          type
          extrinsicHash
          extrinsicIndex
          blockHeight
          eventIndex
          reefswapAction
          from { id evmAddress }
          to { id evmAddress }
          fromEvmAddress
          toEvmAddress
          token {
            id
            name
            symbol
            decimals
            contractData
          }
        }
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`;

const toTopicAddress = (address: string) => {
  const normalized = address.replace(/^0x/, "").toLowerCase();
  return `0x${normalized.padStart(64, "0")}`;
};

const topicToAddress = (topic?: string) => {
  if (!topic || topic.length < 26) return undefined;
  return `0x${topic.slice(-40).toLowerCase()}`;
};

interface ApprovalEventResponse {
  contractAddress?: string | null;
  topic2?: string | null;
  dataParsed?: { args?: unknown[] } | null;
  dataRaw?: string | null;
  timestamp?: string | null;
}

const decodeApprovalValue = (event: ApprovalEventResponse): bigint | undefined => {
  const parsedValue = event.dataParsed?.args?.[2];
  if (typeof parsedValue === "string") {
    try {
      return BigInt(parsedValue);
    } catch (error) {
      console.warn("[wallet] Unable to parse approval value", error);
    }
  }

  if (typeof event.dataRaw === "string" && event.dataRaw.startsWith("0x")) {
    try {
      const [value] = decodeAbiParameters([{ type: "uint256" }], event.dataRaw as `0x${string}`);
      return BigInt(value.toString());
    } catch (error) {
      console.warn("[wallet] Unable to decode approval data", error);
    }
  }

  return undefined;
};

const fetchAllowances = async (
  account: WalletAccount,
  tokenMap: Map<string, WalletToken>,
): Promise<Allowance[]> => {
  const runtime = getRuntime();
  const owner = account.evmAddress ?? account.address;
  if (!owner || !runtime.network?.graphqlExplorerUrl) {
    return [];
  }

  const endpoint = runtime.network.graphqlExplorerUrl;
  if (typeof endpoint !== "string") {
    return [];
  }
  const graphqlUrl = normalizeGraphqlUrl(endpoint);
  const ownerTopic = toTopicAddress(owner);

  try {
    const response = await fetch(graphqlUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        query: `
          query ApprovalEvents($owner: String!, $limit: Int!) {
            evmEvents(
              limit: $limit,
              orderBy: timestamp_DESC,
              where: { topic0_eq: "${APPROVAL_TOPIC}", topic1_eq: $owner }
            ) {
              contractAddress
              topic2
              timestamp
              dataParsed
              dataRaw
            }
          }
        `,
        variables: {
          owner: ownerTopic,
          limit: MAX_FETCHED_APPROVAL_EVENTS,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Indexer request failed with status ${response.status}`);
    }

    const payload = await response.json();
    const events: ApprovalEventResponse[] = payload?.data?.evmEvents ?? [];

    const byKey = new Map<string, Allowance>();
    for (const event of events) {
      const tokenAddress = event.contractAddress?.toLowerCase();
      if (!tokenAddress) continue;
      const spender = topicToAddress(event.topic2 ?? undefined);
      if (!spender) continue;
      const token = tokenMap.get(tokenAddress);
      if (!token) continue;

      const rawValue = decodeApprovalValue(event);
      if (rawValue === undefined) continue;

      if (rawValue === ZERO) {
        // latest event revoked the allowance; ensure it does not persist
        const key = `${tokenAddress}-${spender}`;
        byKey.delete(key);
        continue;
      }

      const amount = formatUnits(rawValue, token.decimals);
      const updatedAt = event.timestamp ? new Date(event.timestamp) : new Date();
      const key = `${tokenAddress}-${spender}`;
      if (byKey.has(key)) continue;

      byKey.set(key, {
        id: `${account.id}-${tokenAddress}-${spender}`,
        owner: account.address,
        spender,
        token,
        amount,
        updatedAt,
        expiresAt: undefined,
      });
    }

    return Array.from(byKey.values());
  } catch (error) {
    console.warn("[wallet] Failed to fetch allowances", error);
    return [];
  }
};

const getExplorerTxUrl = (hash: string) => {
  const base = getRuntime().network?.reefscanUrl;
  if (typeof base !== "string" || base.length === 0) return undefined;
  try {
    const normalized = base.endsWith("/") ? base : `${base}/`;
    return new URL(`tx/${hash}`, normalized as string | URL).toString();
  } catch (error) {
    console.warn("[wallet] Failed to build explorer url", error);
    return undefined;
  }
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
    console.warn("[wallet] Transaction wait failed", error);
    throw error;
  }
  return {
    hash: tx.hash,
    explorerUrl: getExplorerTxUrl(tx.hash),
    finalizedAt,
  };
};

const resolveRecipientAddress = async (input: string): Promise<`0x${string}`> => {
  const normalized = cleanAddressInput(input);
  if (!normalized) {
    throw new Error("Recipient address is required");
  }
  if (isHexAddress(normalized)) {
    return toChecksumHex(normalized);
  }

  const runtime = getRuntime();
  const provider = runtime.provider as { api?: { query?: { evmAccounts?: { evmAddresses: (account: string) => Promise<any>; }; }; }; } | undefined;
  if (!provider?.api?.query?.evmAccounts?.evmAddresses) {
    throw new Error("Wallet provider not ready");
  }

  try {
    const value = await provider.api.query.evmAccounts.evmAddresses(normalized);
    const evmAddress = typeof value?.toString === "function" ? value.toString() : String(value ?? "");
    if (!isHexAddress(evmAddress)) {
      throw new Error("Recipient has no associated EVM address");
    }
    return toChecksumHex(evmAddress);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Unable to resolve recipient address");
  }
};

const submitNativeTransfer = async (
  signer: ReefSigner,
  recipient: `0x${string}`,
  amount: string,
  decimals: number,
) => {
  const value = parseUnits(amount, decimals);
  return sendTransaction(signer, { to: recipient, value, data: '0x' });
};

const submitTokenTransfer = async (
  signer: ReefSigner,
  token: WalletToken,
  recipient: `0x${string}`,
  amount: string,
) => {
  if (!token.address) {
    throw new Error("Token address unavailable for transfer");
  }
  const parsedAmount = parseUnits(amount, token.decimals);
  const data = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: "transfer",
    args: [recipient, parsedAmount],
  });
  return sendTransaction(signer, {
    to: token.address as `0x${string}`,
    data,
    value: ZERO,
  });
};

const submitApprove = async (
  signer: ReefSigner,
  token: WalletToken,
  spender: string,
  amount: bigint,
) => {
  if (!token.address) {
    throw new Error("Token address unavailable for approval");
  }
  const data = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: "approve",
    args: [spender as `0x${string}`, amount],
  });
  return sendTransaction(signer, {
    to: token.address as `0x${string}`,
    data,
    value: ZERO,
  });
};

export const enableExtension = async () => {
  if (!isBrowser) return [] as WalletAccount[];
  try {
    const extension = await loadExtension();
    if (!extension) return [];
    await extension.web3Enable("Reef All-in-One");
    const accounts = await extension.web3Accounts();
    return accounts.map(mapExtensionAccount);
  } catch (error: unknown) {
    console.warn("[wallet] Failed to enable extension", error);
    return [];
  }
};

export const fetchAccounts = async (): Promise<WalletAccount[]> => {
  if (!isBrowser) return [];
  const extension = await loadExtension();
  if (!extension) return [];
  const accounts = await extension.web3Accounts().catch((error: unknown) => {
    console.warn("[wallet] Failed to fetch accounts", error);
    return [];
  });
  return accounts.map(mapExtensionAccount);
};

export const fetchPortfolio = async (
  account: WalletAccount,
): Promise<{ tokens: WalletToken[]; allowances: Allowance[]; history: Transaction[] }> => {
  const signer = getRuntimeSigner(account.id);
  const network = getRuntime().network;
  const streams = getRuntime().streams;
  const selectedSignerId = getRuntime().selectedSignerId;

  if (!signer || !network) {
    return { tokens: FEATURED_TOKENS, allowances: [], history: [] };
  }

  const reefTokens = await reefApi.loadSignerTokens(signer, network).catch((error: unknown) => {
    console.warn("[wallet] Failed to load tokens", error);
    return [] as ReefToken[];
  });

  const priceEntries = await safeFirstValue<TokenWithAmount[] | null | undefined>(
    streams?.selectedTokenPrices$ as import("rxjs").Observable<TokenWithAmount[] | null | undefined> | undefined,
  );
  const priceLookup = buildPriceLookup(priceEntries ?? undefined);

  const walletTokens = reefTokens
    .map((token) => toWalletToken(token, priceLookup))
    .filter((token): token is WalletToken => Boolean(token));

  const tokenMap = new Map<string, WalletToken>();
  walletTokens.forEach((token) => {
    tokenMap.set((token.address ?? token.id).toLowerCase(), token);
  });

  const allowances = await fetchAllowances(account, tokenMap);

  const shouldLoadHistory = streams && selectedSignerId === account.id;
  const historyStream = streams?.selectedTransactionHistory$ as import("rxjs").Observable<ReefTokenTransfer[] | null | undefined> | undefined;
  const historyTransfers = shouldLoadHistory ? await safeFirstValue<ReefTokenTransfer[] | null | undefined>(historyStream) : undefined;

  const history = mapHistory(historyTransfers ?? undefined);

  return {
    tokens: walletTokens.length > 0 ? walletTokens : FEATURED_TOKENS,
    allowances,
    history,
  };
};

interface HistoryEdge {
  cursor?: string | null;
  node?: {
    id?: string | null;
    amount?: string | null;
    timestamp?: string | null;
    success?: boolean | null;
    type?: string | null;
    extrinsicHash?: string | null;
    extrinsicIndex?: string | null;
    blockHeight?: number | null;
    reefswapAction?: string | null;
    from?: { id?: string | null; evmAddress?: string | null } | null;
    to?: { id?: string | null; evmAddress?: string | null } | null;
    fromEvmAddress?: string | null;
    toEvmAddress?: string | null;
    eventIndex?: number | null;
    token?: {
      id?: string | null;
      name?: string | null;
      symbol?: string | null;
      decimals?: number | null;
      contractData?: { decimals?: number | null } | null;
    } | null;
  } | null;
}

export interface HistoryPage {
  items: Transaction[];
  nextCursor?: string;
}

export const fetchHistoryPage = async (
  account: WalletAccount,
  limit: number,
  cursor?: string,
): Promise<HistoryPage> => {
  const runtime = getRuntime();
  const endpoint = runtime.network?.graphqlExplorerUrl;
  if (typeof endpoint !== "string" || endpoint.length === 0) {
    return { items: [], nextCursor: undefined };
  }

  const graphqlUrl = normalizeGraphqlUrl(endpoint);
  const owner = sanitizeAddress(account.address) ?? account.address ?? "";
  const evm = sanitizeAddress(account.evmAddress) ?? undefined;
  const evmLower = evm?.toLowerCase();

  try {
    const response = await fetch(graphqlUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        query: HISTORY_CONNECTION_QUERY,
        variables: {
          owner,
          evm: evm ?? owner,
          limit,
          cursor: cursor ?? null,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`History request failed with status ${response.status}`);
    }

    const payload = await response.json();
    const connection = payload?.data?.transfersConnection;
    const edges: HistoryEdge[] = connection?.edges ?? [];

    const transfers: ReefTokenTransfer[] = edges
      .map((edge) => edge?.node)
      .filter((node): node is NonNullable<HistoryEdge["node"]> => Boolean(node))
      .map((node) => {
        const nodeFromEvm = sanitizeAddress(node.fromEvmAddress);
        const nodeToEvm = sanitizeAddress(node.toEvmAddress);
        const tokenInfo = node.token ?? {};
        const decimals = tokenInfo.contractData?.decimals ?? tokenInfo.decimals ?? 18;
        const amount = node.amount ?? "0";

        const fromAccount = node.from ?? {};
        const toAccount = node.to ?? {};

        const fromAddress = nodeFromEvm
          ?? sanitizeAddress(fromAccount.evmAddress)
          ?? sanitizeAddress(fromAccount.id)
          ?? owner;

        const toAddress = nodeToEvm
          ?? sanitizeAddress(toAccount.evmAddress)
          ?? sanitizeAddress(toAccount.id)
          ?? owner;

        const candidateTargets = [
          toAddress,
          nodeToEvm ?? "",
          sanitizeAddress(toAccount.evmAddress) ?? "",
        ].filter((value): value is string => Boolean(value));

        const extrinsicIndex = node.extrinsicIndex !== null && node.extrinsicIndex !== undefined
          ? Number.parseInt(String(node.extrinsicIndex), 10)
          : undefined;

        const inbound = candidateTargets.some((candidate) => {
          const trimmed = candidate.trim();
          if (trimmed.startsWith('0x')) {
            return evmLower ? trimmed.toLowerCase() === evmLower : false;
          }
          return trimmed === owner;
        });

        const tokenPartial: Omit<Partial<ReefToken>, "balance"> & { balance?: unknown; contractType?: string } = {
          balance: amount,
          decimals,
          name: tokenInfo.name ?? undefined,
          symbol: tokenInfo.symbol ?? undefined,
          address: tokenInfo.id ?? undefined,
        };

        const extrinsic: ReefTokenTransfer["extrinsic"] = {
          id: node.id ?? undefined,
          index: extrinsicIndex,
          blockId: node.blockHeight ? String(node.blockHeight) : undefined,
          blockHeight: node.blockHeight ?? undefined,
          hash: node.extrinsicHash ?? undefined,
          eventIndex: node.eventIndex ?? undefined,
        } as any;

        return {
          from: fromAddress,
          to: toAddress,
          inbound,
          timestamp: node.timestamp ? new Date(node.timestamp).getTime() : Date.now(),
          success: Boolean(node.success),
          type: node.type?.toLowerCase?.() ?? "transfer",
          token: tokenPartial,
          extrinsic,
          reefswapAction: node.reefswapAction ?? undefined,
        } as unknown as ReefTokenTransfer;
      });

    const items = mapHistory(transfers);
    const pageInfo = connection?.pageInfo;
    const nextCursor = pageInfo?.hasNextPage ? pageInfo?.endCursor ?? undefined : undefined;

    return { items, nextCursor };
  } catch (error) {
    console.warn("[wallet] Failed to fetch history page", error);
    return { items: [], nextCursor: undefined };
  }
};


export const buildReceiveInfo = async (account: WalletAccount): Promise<WalletReceiveInfo> => {
  return createMockReceiveInfo(account.address, account.evmAddress);
};

export interface SendTransactionInput {
  from: WalletAccount;
  to: string;
  token: WalletToken;
  amount: string;
  memo?: string;
}

export const submitTransfer = async (input: SendTransactionInput): Promise<WalletActionResult> => {
  const signer = getRuntimeSigner(input.from.id);
  if (!signer) {
    throw new Error("No signer available for the selected account");
  }

  const resolvedRecipient = await resolveRecipientAddress(input.to);

  if (input.token.isNative) {
    return submitNativeTransfer(signer, resolvedRecipient, input.amount, input.token.decimals);
  }

  return submitTokenTransfer(signer, input.token, resolvedRecipient, input.amount);
};

export interface RevokeAllowanceInput {
  account: WalletAccount;
  token: WalletToken;
  spender: string;
}

export const revokeAllowance = async (input: RevokeAllowanceInput): Promise<WalletActionResult> => {
  const signer = getRuntimeSigner(input.account.id);
  if (!signer) {
    throw new Error("No signer available for the selected account");
  }
  if (!input.spender.startsWith("0x")) {
    throw new Error("Spender must be an EVM address");
  }
  return submitApprove(signer, input.token, input.spender, ZERO);
};
