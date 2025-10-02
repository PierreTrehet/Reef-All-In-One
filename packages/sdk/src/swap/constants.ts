import type { SwapPool, SwapToken } from "./types";
import { DEFAULT_CHAIN_ID } from "../wallet/constants";

export const REEFSWAP_ROUTER_ADDRESS = "0x91e24d4E9CbF443E4D00E35edB61be763499533c" as const;
export const WRAPPED_REEF_ADDRESS = "0x0000000000000000000000000000000001000000" as const;
export const BPS_DENOMINATOR = 10_000n;
export const DEFAULT_SWAP_FEE_BPS = 30;
export const MAX_ROUTE_LENGTH = 3;
export const QUOTE_DEBOUNCE_MS = 450;
export const FALLBACK_REFRESH_INTERVAL = 30_000;
export const TOKEN_REGISTRY_PAGE_SIZE = 200;

export const ALL_POOLS_QUERY = `
  query AllPools {
    allPools {
      address
      decimals1
      decimals2
      reserved1
      reserved2
      symbol1
      symbol2
      token1
      token2
      name1
      name2
      iconUrl1
      iconUrl2
    }
  }
`;

export const FALLBACK_TOKENS: Record<string, SwapToken> = {
  reef: {
    id: "reef",
    address: WRAPPED_REEF_ADDRESS,
    symbol: "REEF",
    name: "Reef Token",
    decimals: 18,
    chainId: DEFAULT_CHAIN_ID,
    iconUrl: "https://assets.reef.io/tokens/reef.png",
    tags: ["core"],
    isNative: true,
    verified: true,
  },
  rusd: {
    id: "rusd",
    address: "0x0000000000000000000000000000000001000010",
    symbol: "RUSD",
    name: "Reef USD",
    decimals: 18,
    chainId: DEFAULT_CHAIN_ID,
    iconUrl: "https://assets.reef.io/tokens/rusd.png",
    tags: ["stablecoin"],
    verified: true,
    isNative: false,
  },
  usdc: {
    id: "usdc",
    address: "0x0000000000000000000000000000000001000020",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    chainId: DEFAULT_CHAIN_ID,
    iconUrl: "https://assets.reef.io/tokens/usdc.png",
    tags: ["stablecoin"],
    verified: true,
    isNative: false,
  },
  weth: {
    id: "weth",
    address: "0x0000000000000000000000000000000001000030",
    symbol: "WETH",
    name: "Wrapped Ether",
    decimals: 18,
    chainId: DEFAULT_CHAIN_ID,
    iconUrl: "https://assets.reef.io/tokens/weth.png",
    tags: ["bridge"],
    verified: false,
    isNative: false,
  },
};

export const VERIFIED_CONTRACTS_QUERY = `
  query SwapTokens($first: Int!, $after: String, $where: VerifiedContractWhereInput) {
    verifiedContracts: verifiedContractsConnection(
      first: $first
      orderBy: timestamp_DESC
      after: $after
      where: $where
    ) {
      edges {
        cursor
        node {
          id
          name
          type
          contractData
        }
      }
      pageInfo {
        endCursor
        hasNextPage
      }
    }
  }
`;

export const VERIFIED_CONTRACTS_SIMPLE_QUERY = `
  query SwapTokensSimple($limit: Int!, $offset: Int!, $where: VerifiedContractWhereInput) {
    verifiedContracts(
      limit: $limit
      offset: $offset
      orderBy: timestamp_DESC
      where: $where
    ) {
      id
      name
      type
      contractData
    }
  }
`;

export const FALLBACK_POOLS: SwapPool[] = [
  {
    id: `${FALLBACK_TOKENS.reef.address}-${FALLBACK_TOKENS.rusd.address}`,
    address: "0x0000000000000000000000000000000002000001",
    tokenA: FALLBACK_TOKENS.reef,
    tokenB: FALLBACK_TOKENS.rusd,
    reserveA: 5_000_000n * 10n ** 18n,
    reserveB: 4_500_000n * 10n ** 18n,
    feeBps: DEFAULT_SWAP_FEE_BPS,
  },
  {
    id: `${FALLBACK_TOKENS.rusd.address}-${FALLBACK_TOKENS.usdc.address}`,
    address: "0x0000000000000000000000000000000002000002",
    tokenA: FALLBACK_TOKENS.rusd,
    tokenB: FALLBACK_TOKENS.usdc,
    reserveA: 3_000_000n * 10n ** 18n,
    reserveB: 3_000_000n * 10n ** 6n,
    feeBps: DEFAULT_SWAP_FEE_BPS,
  },
  {
    id: `${FALLBACK_TOKENS.reef.address}-${FALLBACK_TOKENS.weth.address}`,
    address: "0x0000000000000000000000000000000002000003",
    tokenA: FALLBACK_TOKENS.reef,
    tokenB: FALLBACK_TOKENS.weth,
    reserveA: 1_500_000n * 10n ** 18n,
    reserveB: 2_500n * 10n ** 18n,
    feeBps: DEFAULT_SWAP_FEE_BPS,
  },
];
