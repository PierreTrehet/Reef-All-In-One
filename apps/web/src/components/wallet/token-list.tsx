'use client';

import { Button, Card, CardContent, CardHeader, CardTitle } from "@ra1o/ui";
import type { WalletToken } from "@ra1o/types";
import { useSelectedAccount, useWalletStore, useWalletTokens } from "@ra1o/sdk";

const formatNumber = (value: string | number, fractionDigits = 4) => {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(numeric)) return value.toString();
  return numeric.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  });
};

const TokenRow = ({ token }: { token: WalletToken }) => (
  <div className="flex items-center justify-between rounded-xl border border-border/40 bg-surface/60 px-4 py-3">
    <div className="flex flex-col">
      <span className="text-sm font-semibold text-foreground">{token.symbol}</span>
      <span className="text-xs text-muted-foreground">{token.name}</span>
    </div>
    <div className="text-right text-sm">
      <p className="font-semibold text-foreground">{formatNumber(token.balance)}</p>
      {token.fiatValue && (
        <p className="text-xs text-muted-foreground">${formatNumber(token.fiatValue, 2)}</p>
      )}
    </div>
  </div>
);

export const TokenList = () => {
  const account = useSelectedAccount();
  const { tokens, isLoading } = useWalletTokens(account);
  const hideZeroBalances = useWalletStore((state) => state.hideZeroBalances);
  const setHideZeroBalances = useWalletStore((state) => state.setHideZeroBalances);
  return (
    <Card className="border-border/60 bg-surface/70">
      <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <CardTitle className="text-base">Portfolio</CardTitle>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>
            {tokens.length} token{tokens.length === 1 ? "" : "s"}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={() => setHideZeroBalances(!hideZeroBalances)}
          >
            {hideZeroBalances ? "Show all" : "Hide zero"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && tokens.length === 0 ? (
          <p className="text-sm text-muted-foreground">Refreshing balances…</p>
        ) : tokens.length === 0 ? (
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>No tokens detected for this account.</p>
            <p className="text-xs">Balances update automatically when new assets reach your wallet.</p>
          </div>
        ) : (
          tokens.map((token) => <TokenRow key={token.id} token={token} />)
        )}
      </CardContent>
    </Card>
  );
};
