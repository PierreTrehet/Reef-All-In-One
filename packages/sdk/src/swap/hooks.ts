'use client';

import { useMutation, useQuery } from "@tanstack/react-query";
import type { WalletAccount, WalletToken, WalletActionResult, SwapQuote } from "@ra1o/types";
import type { TradeType, SwapPool, SwapEdge } from "./types";
import {
  fetchSwapPools,
  fetchRegistryTokens,
  getSwapQuote,
  getSwapAllowanceRequirement,
  approveSwapToken,
  executeSwap,
  wrapNativeToken,
} from "./client";
import type { SwapExecutionRequest, NativeWrapRequest } from "./types";

const swapKeys = {
  all: ["swap"] as const,
  pools: () => [...swapKeys.all, "pools"] as const,
  registry: () => [...swapKeys.all, "registry"] as const,
  quote: (params: {
    tokenIn?: string;
    tokenOut?: string;
    amount?: string;
    tradeType: TradeType;
    slippageBps: number;
    ttlSeconds: number;
  }) =>
    [...swapKeys.all, "quote", params.tokenIn ?? "none", params.tokenOut ?? "none", params.amount ?? "0", params.tradeType, params.slippageBps, params.ttlSeconds] as const,
};

export const useSwapPools = () => {
  return useQuery({
    queryKey: swapKeys.pools(),
    queryFn: fetchSwapPools,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
};

export const useSwapRegistryTokens = (enabled: boolean = true) => {
  return useQuery({
    queryKey: swapKeys.registry(),
    queryFn: fetchRegistryTokens,
    enabled,
    staleTime: 60_000,
    retry: 1,
  });
};

interface UseSwapQuoteArgs {
  account?: WalletAccount;
  tokenIn?: WalletToken;
  tokenOut?: WalletToken;
  amount: string;
  tradeType: TradeType;
  slippageBps: number;
  ttlSeconds: number;
  pools: SwapPool[];
  enabled?: boolean;
}

export const useSwapQuote = ({ pools, enabled = true, ...context }: UseSwapQuoteArgs) => {
  return useQuery<SwapQuote | undefined>({
    queryKey: swapKeys.quote({
      tokenIn: context.tokenIn?.id,
      tokenOut: context.tokenOut?.id,
      amount: context.amount,
      tradeType: context.tradeType,
      slippageBps: context.slippageBps,
      ttlSeconds: context.ttlSeconds,
    }),
    queryFn: () =>
      getSwapQuote({
        account: context.account,
        tokenIn: context.tokenIn,
        tokenOut: context.tokenOut,
        amount: context.amount,
        tradeType: context.tradeType,
        slippageBps: context.slippageBps,
        ttlSeconds: context.ttlSeconds,
        pools,
      }),
    enabled: enabled && pools.length > 0,
    staleTime: 5_000,
    refetchInterval: 10_000,
  });
};

export const useSwapAllowanceRequirement = (
  account: WalletAccount | undefined,
  token: WalletToken | undefined,
  amount: string,
  tradeType: TradeType,
) => {
  return getSwapAllowanceRequirement(account, token, amount, tradeType);
};

export const useApproveSwapToken = () => {
  return useMutation<WalletActionResult, Error, { account: WalletAccount; token: WalletToken; amount: string }>(
    {
      mutationFn: ({ account, token, amount }) => approveSwapToken(account, token, amount),
    },
  );
};

export const useExecuteSwap = () => {
  return useMutation<WalletActionResult, Error, SwapExecutionRequest>({
    mutationFn: (request) => executeSwap(request),
  });
};

export const useWrapNative = () => {
  return useMutation<WalletActionResult, Error, NativeWrapRequest>({
    mutationFn: (request) => wrapNativeToken(request),
  });
};

export type { TradeType, SwapPool, SwapEdge } from "./types";
