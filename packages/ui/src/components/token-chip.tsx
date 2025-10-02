import * as React from "react";
import { cn } from "../lib/cn";

export interface TokenChipProps extends React.HTMLAttributes<HTMLDivElement> {
  symbol: string;
  name?: string;
  iconUrl?: string;
  balance?: string;
  status?: "active" | "inactive" | "deprecated";
}

const statusMap: Record<NonNullable<TokenChipProps["status"]>, string> = {
  active: "bg-success/10 text-success",
  inactive: "bg-muted/80 text-muted-foreground",
  deprecated: "bg-warning/15 text-warning",
};

export const TokenChip = React.forwardRef<HTMLDivElement, TokenChipProps>(
  ({ className, symbol, name, iconUrl, balance, status = "active", ...props }, ref) => {
    const initials = React.useMemo(() => symbol?.slice(0, 3).toUpperCase(), [symbol]);

    return (
      <div
        ref={ref}
        className={cn(
          "flex items-center justify-between gap-4 rounded-2xl border border-border/60 bg-surface/60 px-4 py-3 shadow-card",
          className,
        )}
        {...props}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/80 to-secondary/80 text-sm font-semibold text-primary-foreground">
            {iconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={iconUrl} alt={`${symbol} logo`} className="h-10 w-10 rounded-xl object-cover" />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">{symbol}</span>
            {name && <span className="text-xs text-muted-foreground">{name}</span>}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 text-right">
          {balance && <span className="text-sm font-medium text-foreground">{balance}</span>}
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium", statusMap[status])}>
            {status === "active" ? "Live" : status === "inactive" ? "Paused" : "Deprecated"}
          </span>
        </div>
      </div>
    );
  },
);

TokenChip.displayName = "TokenChip";
