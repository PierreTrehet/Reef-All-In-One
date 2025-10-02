'use client';

import { Button, Card, CardContent, CardHeader, CardTitle } from "@ra1o/ui";
import type { Allowance } from "@ra1o/types";
import { useSelectedAccount, useWalletAllowances, useRevokeAllowance, shortenAddress } from "@ra1o/sdk";

const formatAmount = (amount: string) => {
  const numeric = Number(amount);
  if (Number.isNaN(numeric) || !Number.isFinite(numeric)) return amount;
  return numeric.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 4 });
};

const AllowanceRow = ({ allowance, onRevoke, isProcessing }: { allowance: Allowance; onRevoke: () => void; isProcessing: boolean }) => (
  <div className="flex items-center justify-between rounded-xl border border-border/40 px-4 py-3">
    <div className="flex flex-col">
      <span className="text-sm font-semibold text-foreground">{allowance.token.symbol}</span>
      <span className="text-xs text-muted-foreground">Spender {shortenAddress(allowance.spender)}</span>
    </div>
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">{formatAmount(allowance.amount)}</span>
      <Button variant="outline" size="sm" onClick={onRevoke} disabled={isProcessing}>
        {isProcessing ? "Revoking…" : "Revoke"}
      </Button>
    </div>
  </div>
);

export const AllowanceList = () => {
  const account = useSelectedAccount();
  const { allowances, isLoading } = useWalletAllowances(account);
  const revokeMutation = useRevokeAllowance();

  return (
    <Card className="border-border/60 bg-surface/70">
      <CardHeader>
        <CardTitle className="text-base">Allowances</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && allowances.length === 0 ? (
          <p className="text-sm text-muted-foreground">Fetching allowances…</p>
        ) : allowances.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active allowances for this account.</p>
        ) : (
          allowances.map((allowance) => (
            <AllowanceRow
              key={allowance.id}
              allowance={allowance}
              isProcessing={revokeMutation.isPending}
              onRevoke={() => account && revokeMutation.mutate({ account, allowance })}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
};
