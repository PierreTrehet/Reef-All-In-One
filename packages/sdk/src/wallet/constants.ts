import type { WalletTokenAllowlistEntry, WalletToken } from "@ra1o/types";

export const DEFAULT_CHAIN_ID = "reef-mainnet";

export const ALLOWLIST: WalletTokenAllowlistEntry[] = [
  {
    id: "reef",
    token: {
      id: "reef",
      symbol: "REEF",
      name: "Reef Token",
      decimals: 18,
      chainId: DEFAULT_CHAIN_ID,
      isNative: true,
      verified: true,
      tags: [],
    },
    featured: true,
  },
  {
    id: "rusd",
    token: {
      id: "rusd",
      symbol: "RUSD",
      name: "Reef USD",
      decimals: 18,
      chainId: DEFAULT_CHAIN_ID,
      verified: true,
      isNative: false,
      tags: [],
    },
    featured: true,
  },
  {
    id: "reef-usdc",
    token: {
      id: "reef-usdc",
      symbol: "USDC",
      name: "USD Coin (Reef)",
      decimals: 6,
      chainId: DEFAULT_CHAIN_ID,
      verified: true,
      isNative: false,
      tags: [],
    },
    featured: false,
  },
];

export const FEATURED_TOKENS: WalletToken[] = ALLOWLIST.filter((entry) => entry.featured).map((entry) => ({
  ...entry.token,
  balance: "0",
  imported: false,
}));

export const REFRESH_INTERVAL_MS = 15_000;
export const HISTORY_PAGE_SIZE = 25;
