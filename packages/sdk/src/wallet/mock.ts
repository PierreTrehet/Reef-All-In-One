import type {
  Allowance,
  Token,
  Transaction,
  WalletReceiveInfo,
  WalletToken,
} from "@ra1o/types";
import { ALLOWLIST, DEFAULT_CHAIN_ID } from "./constants";

const random = (min: number, max: number) => Math.random() * (max - min) + min;

const withDecimals = (value: number, decimals = 4) => value.toFixed(decimals);

const demoSpenders = [
  "0x8d8e32d6f00564e2c8d1d9a70d529d5900dffba0",
  "0xf2a8a556a4dfaad0db1f2fd56a67a3f8b4a0d898",
  "0x91a833d7567808ed0c2f9c0fb6c1d2f87d9eeb47",
];

export const createMockTokens = (accountId: string): WalletToken[] => {
  return ALLOWLIST.map((entry, index) => ({
    ...entry.token,
    balance: withDecimals(random(50, 5_000)),
    fiatValue: random(50, 10_000),
    priceChange24h: random(-15, 32),
    imported: index > 1,
  }));
};

const transactionTypes: Transaction["type"][] = [
  "transfer",
  "swap",
  "stake",
  "bridge",
];

export const createMockHistory = (account: string): Transaction[] => {
  return Array.from({ length: 12 }).map((_, index) => {
    const createdAt = new Date(Date.now() - index * 86_400_000 * random(0.5, 1.5));
    return {
      id: `${account}-tx-${index}`,
      hash: `0x${Math.random().toString(16).slice(2, 10)}${Math.random().toString(16).slice(2, 10)}`,
      chainId: DEFAULT_CHAIN_ID,
      from: account,
      to: demoSpenders[index % demoSpenders.length],
      type: transactionTypes[index % transactionTypes.length],
      status: index % 3 === 0 ? "pending" : "finalized",
      amount: withDecimals(random(5, 400)),
      fee: withDecimals(random(0.01, 0.15)),
      createdAt,
      finalizedAt: index % 3 === 0 ? undefined : new Date(createdAt.getTime() + 6_000),
      memo: `Mock transaction ${createdAt.toLocaleString()}`,
    } as Transaction;
  });
};

export const createMockAllowances = (owner: string, tokens: Token[]): Allowance[] => {
  return tokens.slice(0, 2).map((token, index) => ({
    id: `${owner}-${token.symbol}-${index}`,
    owner,
    spender: demoSpenders[index % demoSpenders.length],
    token,
    amount: withDecimals(random(50, 2000)),
    updatedAt: new Date(Date.now() - index * 36_000_00),
    expiresAt: index % 2 === 0 ? new Date(Date.now() + 7 * 86_400_000) : undefined,
  }));
};

export const createMockReceiveInfo = (ss58Address: string, evmAddress?: string): WalletReceiveInfo => {
  const payload = JSON.stringify({ ss58Address, evmAddress });
  const qrCode = typeof window !== 'undefined' && typeof window.btoa === 'function'
    ? window.btoa(payload)
    : typeof Buffer !== 'undefined'
      ? Buffer.from(payload).toString('base64')
      : payload;
  return {
    ss58Address,
    evmAddress,
    qrCode,
  };
};
