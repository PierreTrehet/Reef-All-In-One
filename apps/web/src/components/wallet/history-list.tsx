'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@ra1o/ui";
import { useSelectedAccount, useWalletHistory, shortenAddress } from "@ra1o/sdk";
import type { ReactNode } from "react";
import type { Transaction } from "@ra1o/types";

const formatDate = (date?: Date) => {
  if (!date) return "Pending";
  return date.toLocaleString();
};

const statusColor: Record<Transaction["status"], string> = {
  pending: "text-warning",
  inBlock: "text-info",
  finalized: "text-success",
  failed: "text-danger",
  dropped: "text-muted-foreground",
};

export const HistoryRow = ({ tx }: { tx: Transaction }) => (
  <div className="flex flex-col gap-1 rounded-xl border border-border/40 px-4 py-3">
    <div className="flex items-center justify-between">
      <span className="text-sm font-semibold text-foreground">{tx.type}</span>
      <span className={`text-xs font-medium ${statusColor[tx.status]}`}>{tx.status}</span>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>{formatDate(tx.createdAt)}</span>
      {tx.to && <span>→ {shortenAddress(tx.to)}</span>}
      {tx.amount && <span>{tx.amount}</span>}
    </div>
    {tx.memo && <span className="text-xs text-muted-foreground">{tx.memo}</span>}
  </div>
);

export const HistoryRows = ({ entries }: { entries: Transaction[] }) => (
  <div className="space-y-3">
    {entries.map((tx) => (
      <HistoryRow key={tx.id} tx={tx} />
    ))}
  </div>
);

interface HistoryListProps {
  entries?: Transaction[];
  isLoading?: boolean;
  emptyState?: ReactNode;
}

export const HistoryList = ({ entries, isLoading: externalLoading, emptyState }: HistoryListProps = {}) => {
  const account = useSelectedAccount();
  const { history, isLoading } = useWalletHistory(account);

  const items = entries ?? history;
  const loading = externalLoading ?? isLoading;

  return (
    <Card className="border-border/60 bg-surface/70">
      <CardHeader>
        <CardTitle className="text-base">Recent activity</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Loading history…</p>
        ) : items.length === 0 ? (
          emptyState ?? <p className="text-sm text-muted-foreground">No on-chain activity yet.</p>
        ) : (
          <HistoryRows entries={items} />
        )}
      </CardContent>
    </Card>
  );
};
