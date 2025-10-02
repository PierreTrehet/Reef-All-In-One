'use client';

import { useEffect } from "react";
import { Button } from "@ra1o/ui";
import { HistoryRows } from "./history-list";
import { useInfiniteWalletHistory, useSelectedAccount, useWalletHistory } from "@ra1o/sdk";

interface HistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const HistoryDialog = ({ open, onOpenChange }: HistoryDialogProps) => {
  const account = useSelectedAccount();
  const historyQuery = useInfiniteWalletHistory(account);
  const fallbackHistory = useWalletHistory(account);

  const isConnected = Boolean(account);
  const loading = historyQuery.isLoading;

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  if (!open) return null;

  const pages = historyQuery.data?.pages ?? [];
  let entries = pages.flatMap((page) => page.items);
  if (entries.length === 0 && fallbackHistory.history.length > 0) {
    entries = fallbackHistory.history;
  }
  const isEmpty = !loading && entries.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-background/60 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />
      <div className="relative z-10 flex w-full max-w-4xl flex-col gap-4 rounded-3xl border border-border/70 bg-surface/95 p-6 shadow-glow">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Wallet history</p>
            <h2 className="text-2xl font-semibold text-foreground">Recent transactions</h2>
            <p className="text-sm text-muted-foreground">Transfers, swaps and staking actions executed from your connected accounts.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto pr-1">
          {!isConnected ? (
            <p className="text-sm text-muted-foreground">Connect your Reef wallet to view full history.</p>
          ) : loading && entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">Loading history…</p>
          ) : isEmpty ? (
            <p className="text-sm text-muted-foreground">No on-chain activity yet.</p>
          ) : (
            <HistoryRows entries={entries} />
          )}
        </div>
        {isConnected &&
          (historyQuery.hasNextPage || historyQuery.isFetchingNextPage) &&
          entries.length === (historyQuery.data?.pages?.flatMap((page) => page.items)?.length ?? 0) && (
            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => historyQuery.fetchNextPage()}
                disabled={!historyQuery.hasNextPage || historyQuery.isFetchingNextPage}
              >
              {historyQuery.isFetchingNextPage ? 'Loading...' : 'Load more'}
              </Button>
            </div>
          )}
      </div>
    </div>
  );
};
