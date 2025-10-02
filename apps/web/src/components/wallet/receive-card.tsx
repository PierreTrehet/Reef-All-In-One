'use client';

import { useState } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, useToast } from "@ra1o/ui";
import { useSelectedAccount, useWalletReceiveInfo, shortenAddress } from "@ra1o/sdk";

const copyToClipboard = async (value: string) => {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return false;
    }
    await navigator.clipboard.writeText(value);
    return true;
  } catch (error) {
    console.warn("[wallet] clipboard copy failed", error);
    return false;
  }
};

export const ReceiveCard = () => {
  const account = useSelectedAccount();
  const { data, isLoading } = useWalletReceiveInfo(account);
  const { publish } = useToast();
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = async (label: string, value: string) => {
    if (!value) return;
    const success = await copyToClipboard(value);
    if (success) {
      setCopied(label);
      publish({
        title: `${label} copied`,
        description: shortenAddress(value),
        variant: "success",
      });
      setTimeout(() => setCopied(null), 2_000);
    } else {
      publish({
        title: `Unable to copy ${label}`,
        variant: "danger",
      });
    }
  };

  return (
    <Card className="border-border/60 bg-surface/70">
      <CardHeader>
        <CardTitle className="text-base">Receive funds</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading || !data ? (
          <p className="text-sm text-muted-foreground">Preparing receive details…</p>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-border/40 bg-surface/80 px-4 py-3">
              <p className="text-xs uppercase text-muted-foreground">SS58 address</p>
              <p className="text-sm font-semibold text-foreground">{data.ss58Address}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => handleCopy("SS58 address", data.ss58Address)}
              >
                {copied === "SS58 address" ? "Copied" : "Copy"}
              </Button>
            </div>
            {data.evmAddress && (
              <div className="rounded-xl border border-border/40 bg-surface/80 px-4 py-3">
                <p className="text-xs uppercase text-muted-foreground">EVM address</p>
                <p className="text-sm font-semibold text-foreground">{data.evmAddress}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => handleCopy("EVM address", data.evmAddress!)}
                >
                  {copied === "EVM address" ? "Copied" : "Copy"}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
