'use client';

import * as React from "react";
import type { WalletToken } from "@ra1o/types";
import { cn } from "@ra1o/ui";

export interface TokenSelectorProps {
  label: string;
  tokens: WalletToken[];
  selected?: WalletToken;
  onSelect: (token: WalletToken) => void;
  disabled?: boolean;
}

export const TokenSelector: React.FC<TokenSelectorProps> = ({ label, tokens, selected, onSelect, disabled }) => {
  const handleChange = React.useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const token = tokens.find((item) => item.id === event.target.value);
      if (token) {
        onSelect(token);
      }
    },
    [onSelect, tokens],
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
        <span>{label}</span>
        {selected ? <span className="text-foreground/70">{selected.symbol}</span> : <span>—</span>}
      </div>
      <select
        className={cn(
          "h-12 w-full rounded-xl border border-border/70 bg-surface/80 px-3 text-sm font-medium text-foreground shadow-inner focus:outline-none focus:ring-2 focus:ring-primary/60",
          disabled && "cursor-not-allowed opacity-60",
        )}
        value={selected?.id ?? ""}
        onChange={handleChange}
        disabled={disabled || tokens.length === 0}
      >
        <option value="" disabled>
          Select token
        </option>
        {tokens.map((token) => (
          <option key={token.id} value={token.id}>
            {token.symbol} · {token.name}
          </option>
        ))}
      </select>
    </div>
  );
};
