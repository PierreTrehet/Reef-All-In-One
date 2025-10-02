import * as React from "react";
import { cn } from "../lib/cn";

export interface StatTileProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  change?: {
    value: string;
    direction: "up" | "down" | "flat";
  };
  icon?: React.ReactNode;
  helper?: string;
}

const changeColors: Record<"up" | "down" | "flat", string> = {
  up: "bg-success/10 text-success",
  down: "bg-danger/15 text-danger",
  flat: "bg-muted/60 text-muted-foreground",
};

export const StatTile = React.forwardRef<HTMLDivElement, StatTileProps>(
  ({ className, label, value, change, icon, helper, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-2xl border border-border/70 bg-surface/60 p-5 backdrop-blur shadow-card",
        "transition hover:shadow-glow",
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 text-3xl font-semibold text-foreground">{value}</p>
        </div>
        {icon && <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/50 text-primary">{icon}</div>}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        {change && (
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium", changeColors[change.direction])}>
            <span aria-hidden>{change.direction === "up" ? "▲" : change.direction === "down" ? "▼" : "⟷"}</span>
            {change.value}
          </span>
        )}
        {helper && <span className="ml-auto text-xs text-muted-foreground">{helper}</span>}
      </div>
    </div>
  ),
);

StatTile.displayName = "StatTile";
