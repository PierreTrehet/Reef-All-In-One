'use client';

import * as React from "react";
import type { SwapQuote } from "@ra1o/types";
import type { TradeType } from "@ra1o/sdk";

const formatBps = (bps: number) => {
  const value = (bps ?? 0) / 100;
  if (Number.isNaN(value)) return "0%";
  return `${value.toFixed(2)}%`;
};

export interface RouteDetailsProps {
  quote?: SwapQuote;
  isLoading?: boolean;
  tradeType: TradeType;
}

export const RouteDetails: React.FC<RouteDetailsProps> = ({ quote, isLoading, tradeType }) => {
  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Fetching best route...</p>;
  }

  if (!quote) {
    return <p className="text-sm text-muted-foreground">Enter an amount to preview the route.</p>;
  }

  const legs = quote.route ?? [];
  const priceImpact = formatBps(quote.priceImpactBps ?? 0);
  const symbols: string[] = [];
  if (legs.length > 0) {
    symbols.push(legs[0].tokenIn.symbol);
    legs.forEach((leg) => symbols.push(leg.tokenOut.symbol));
  }

  return (
    <div className="space-y-3 text-sm text-muted-foreground">
      <div className="flex items-center justify-between">
        <span>Price impact</span>
        <span className={quote.priceImpactBps > 100 ? "text-danger" : "text-foreground"}>{priceImpact}</span>
      </div>
      <div className="flex items-center justify-between">
        <span>{tradeType === "exactIn" ? "Minimum received" : "Maximum sold"}</span>
        <span className="text-foreground">{tradeType === "exactIn" ? quote.amountOut : quote.amountIn}</span>
      </div>
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Route</p>
        <div className="flex flex-wrap items-center gap-1 text-xs text-foreground">
          {symbols.length === 0 ? <span>Direct swap</span> : <span>{symbols.join(' -> ')}</span>}
        </div>
      </div>
    </div>
  );
};
