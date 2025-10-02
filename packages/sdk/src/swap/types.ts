import type { Token, SwapLeg, SwapQuote, WalletAccount, WalletToken, SwapAllowanceRequirement } from "@ra1o/types";

export type TradeType = "exactIn" | "exactOut";

export interface SwapToken extends Token {
  address: string;
}

export interface SwapPool {
  id: string;
  address: string;
  tokenA: SwapToken;
  tokenB: SwapToken;
  reserveA: bigint;
  reserveB: bigint;
  feeBps: number;
  updatedAt?: Date;
}

export interface SwapEdge {
  pool: SwapPool;
  tokenIn: SwapToken;
  tokenOut: SwapToken;
}

export interface SwapRouteResult {
  route: SwapEdge[];
  amountIn: bigint;
  amountOut: bigint;
  legs: SwapLeg[];
  priceImpactBps: number;
  estimatedFee: string;
}

export interface SwapQuoteContext {
  account?: WalletAccount;
  tokenIn?: WalletToken;
  tokenOut?: WalletToken;
  amount: string;
  tradeType: TradeType;
  slippageBps: number;
  ttlSeconds: number;
  pools: SwapPool[];
  now?: () => number;
}

export interface AllowanceCheckContext {
  account?: WalletAccount;
  token?: WalletToken;
  amount: string;
  tradeType: TradeType;
}

export interface SwapExecutionRequest {
  account: WalletAccount;
  quote: SwapQuote;
  route: SwapEdge[];
  tradeType: TradeType;
  tokenIn: WalletToken;
  tokenOut: WalletToken;
}

export interface NativeWrapRequest {
  account: WalletAccount;
  amount: string;
  direction: "wrap" | "unwrap";
  slippageBps?: number;
}

export type SwapAllowanceResult = SwapAllowanceRequirement | undefined;
