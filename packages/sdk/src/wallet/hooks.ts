'use client';

import { useMemo } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Allowance,
  Transaction,
  WalletAccount,
  WalletActionResult,
  WalletReceiveInfo,
  WalletToken,
} from "@ra1o/types";
import { FEATURED_TOKENS, REFRESH_INTERVAL_MS, HISTORY_PAGE_SIZE } from "./constants";
import { buildReceiveInfo, fetchPortfolio, fetchHistoryPage, revokeAllowance, submitTransfer } from "./client";
import type { HistoryPage } from "./client";
import { useWalletStore } from "./state";

const walletKeys = {
  all: ["wallet"] as const,
  accounts: () => [...walletKeys.all, "accounts"] as const,
  portfolio: (accountId: string) => [...walletKeys.all, "portfolio", accountId] as const,
  receive: (accountId: string) => [...walletKeys.all, "receive", accountId] as const,
  historyInfinite: (accountId: string) => [...walletKeys.all, "history-infinite", accountId] as const,
};

export const useWalletAccounts = () => {
  const accounts = useWalletStore((state) => state.accounts);
  const status = useWalletStore((state) => state.connectionStatus);
  const errorMessage = useWalletStore((state) => state.connectionError);

  return {
    data: accounts,
    isLoading: status === "idle" || status === "loading",
    error: errorMessage ? new Error(errorMessage) : undefined,
    refetch: () => undefined,
  } as const;
};

export const useSelectedAccount = (): WalletAccount | undefined => {
  const selectedId = useWalletStore((state) => state.selectedAccountId);
  const accounts = useWalletStore((state) => state.accounts);
  return useMemo(() => accounts.find((account) => account.id === selectedId) ?? accounts[0], [accounts, selectedId]);
};

export const useWalletPortfolio = (account?: WalletAccount) => {
  const runtime = useWalletStore((state) => state.runtime);
  const isRuntimeReady = account ? Boolean(runtime.signerMap[account.id] && runtime.network) : false;
  const queryKey = account
    ? [...walletKeys.portfolio(account.id), runtime.selectedSignerId ?? "runtime"]
    : walletKeys.portfolio("guest");

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      if (!account) {
        return { tokens: FEATURED_TOKENS, allowances: [] as Allowance[], history: [] as Transaction[] };
      }
      const { tokens, allowances, history } = await fetchPortfolio(account);
      return { tokens, allowances, history };
    },
    enabled: Boolean(account && isRuntimeReady),
    refetchInterval: REFRESH_INTERVAL_MS,
    staleTime: REFRESH_INTERVAL_MS,
  });

  return {
    ...query,
    isLoading: query.isLoading || (Boolean(account) && !isRuntimeReady),
  };
};

export const useWalletTokens = (account?: WalletAccount) => {
  const importedTokens = useWalletStore((state) => state.importedTokens);
  const hideZeroBalances = useWalletStore((state) => state.hideZeroBalances);
  const { data, isLoading } = useWalletPortfolio(account);

  const tokens: WalletToken[] = useMemo(() => {
    const portfolioTokens = data?.tokens ?? FEATURED_TOKENS;
    const merged = [...portfolioTokens];
    importedTokens.forEach((token) => {
      if (!merged.some((existing) => existing.id === token.id)) {
        merged.push({ ...token, imported: true, balance: token.balance ?? "0" });
      }
    });
    return hideZeroBalances ? merged.filter((token) => Number(token.balance) > 0) : merged;
  }, [data?.tokens, hideZeroBalances, importedTokens]);

  return {
    tokens,
    isLoading,
  };
};

export const useWalletAllowances = (account?: WalletAccount) => {
  const { data, isLoading } = useWalletPortfolio(account);
  return {
    allowances: data?.allowances ?? [],
    isLoading,
  };
};

export const useWalletHistory = (account?: WalletAccount) => {
  const { data, isLoading } = useWalletPortfolio(account);
  return {
    history: data?.history ?? [],
    isLoading,
  };
};

export const useInfiniteWalletHistory = (account?: WalletAccount, pageSize: number = HISTORY_PAGE_SIZE) => {
  return useInfiniteQuery<HistoryPage>({
    queryKey: account ? walletKeys.historyInfinite(account.id) : walletKeys.historyInfinite("guest"),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }): Promise<HistoryPage> => {
      if (!account) {
        return { items: [], nextCursor: undefined };
      }
      const cursorParam = typeof pageParam === "string" ? pageParam : undefined;
      return fetchHistoryPage(account, pageSize, cursorParam);
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: Boolean(account),
  });
};

export const useWalletReceiveInfo = (account?: WalletAccount) => {
  return useQuery<WalletReceiveInfo>({
    queryKey: account ? walletKeys.receive(account.id) : [walletKeys.receive("guest")],
    queryFn: async () => {
      if (!account) {
        throw new Error("No account selected");
      }
      return buildReceiveInfo(account);
    },
    enabled: Boolean(account),
  });
};

export interface SendTransferArgs {
  account: WalletAccount;
  recipient: string;
  token: WalletToken;
  amount: string;
  memo?: string;
}


export interface RevokeAllowanceArgs {
  account: WalletAccount;
  allowance: Allowance;
}

export const useRevokeAllowance = () => {
  const queryClient = useQueryClient();
  return useMutation<WalletActionResult, Error, RevokeAllowanceArgs>({
    mutationFn: async ({ account, allowance }) => {
      return revokeAllowance({
        account,
        token: allowance.token as WalletToken,
        spender: allowance.spender,
      });
    },
    onSuccess: (_, { account }) => {
      queryClient.invalidateQueries({ queryKey: walletKeys.portfolio(account.id) });
    },
  });
};

export const useSendTransfer = () => {
  const queryClient = useQueryClient();
  return useMutation<WalletActionResult, Error, SendTransferArgs>({
    mutationFn: async ({ account, recipient, token, amount, memo }) => {
      return submitTransfer({
        from: account,
        to: recipient,
        token,
        amount,
        memo,
      });
    },
    onSuccess: (_, { account }) => {
      queryClient.invalidateQueries({ queryKey: walletKeys.portfolio(account.id) });
    },
  });
};
