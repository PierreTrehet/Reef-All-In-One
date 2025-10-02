'use client';

import * as React from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@ra1o/ui";

export interface SwapSettingsProps {
  slippageBps: number;
  ttlSeconds: number;
  expertMode: boolean;
  onSlippageChange: (bps: number) => void;
  onTtlChange: (seconds: number) => void;
  onExpertModeChange: (value: boolean) => void;
}

export const SettingsSheet: React.FC<SwapSettingsProps> = ({
  slippageBps,
  ttlSeconds,
  expertMode,
  onSlippageChange,
  onTtlChange,
  onExpertModeChange,
}) => {
  const [open, setOpen] = React.useState(false);
  const [localSlippage, setLocalSlippage] = React.useState(slippageBps.toString());
  const [localTtl, setLocalTtl] = React.useState(ttlSeconds.toString());
  const [localExpert, setLocalExpert] = React.useState(expertMode);

  React.useEffect(() => {
    setLocalSlippage(slippageBps.toString());
  }, [slippageBps]);

  React.useEffect(() => {
    setLocalTtl(ttlSeconds.toString());
  }, [ttlSeconds]);

  React.useEffect(() => {
    setLocalExpert(expertMode);
  }, [expertMode]);

  const persist = React.useCallback(() => {
    const parsedSlippage = Number.parseInt(localSlippage, 10);
    if (!Number.isNaN(parsedSlippage)) {
      onSlippageChange(parsedSlippage);
    }
    const parsedTtl = Number.parseInt(localTtl, 10);
    if (!Number.isNaN(parsedTtl)) {
      onTtlChange(parsedTtl);
    }
    onExpertModeChange(localExpert);
  }, [localSlippage, localTtl, localExpert, onSlippageChange, onTtlChange, onExpertModeChange]);

  const close = React.useCallback(() => {
    setOpen(false);
    persist();
  }, [persist]);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() =>
          setOpen((value) => {
            if (value) {
              persist();
            }
            return !value;
          })
        }
      >
        Settings
      </Button>
      {open ? (
        <Card className="absolute right-0 z-20 mt-2 w-72 border-border/60 bg-background/95 shadow-xl backdrop-blur">
          <CardHeader>
            <CardTitle className="text-base">Swap settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wide text-muted-foreground">Slippage tolerance (bps)</label>
              <Input
                type="number"
                min={0}
                max={1_000}
                value={localSlippage}
                onChange={(event) => setLocalSlippage(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">{(Number(localSlippage) / 100).toFixed(2)}%</p>
            </div>
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wide text-muted-foreground">Transaction deadline (s)</label>
              <Input
                type="number"
                min={30}
                max={3_600}
                value={localTtl}
                onChange={(event) => setLocalTtl(event.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border border-border/60"
                checked={localExpert}
                onChange={(event) => setLocalExpert(event.target.checked)}
              />
              Expert mode
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={close}>
                Close
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
};
