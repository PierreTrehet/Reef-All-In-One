'use client';

import * as React from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, useToast } from "@ra1o/ui";
import {
  useSelectedAccount,
  useWalletTokens,
  useWalletAllowances,
  useSwapStore,
  useSwapPools,
  useSwapQuote,
  useApproveSwapToken,
  useExecuteSwap,
  useSwapAllowanceRequirement,
  useSwapRegistryTokens,
} from "@ra1o/sdk";
import type { WalletToken, SwapLeg } from "@ra1o/types";
import type { SwapPool, SwapEdge, TradeType } from "@ra1o/sdk";
import { parseUnits } from "viem";
import { TokenSelector } from "./token-selector";
import { SettingsSheet } from "./settings-sheet";
import { RouteDetails } from "./route-details";
import { ApproveButton } from "./approve-button";

const isZero = (value: string) => {
  if (!value) return true;
  return Number(value) === 0;
};

const toLower = (value?: string) => value?.toLowerCase();

const buildEdgesFromQuote = (quote: { route: SwapLeg[] }, pools: SwapPool[]): SwapEdge[] => {
  const edges: SwapEdge[] = [];
  if (!quote?.route) return edges;
  quote.route.forEach((leg) => {
    const pool = pools.find((item) => toLower(item.address) === toLower(leg.poolId));
    if (!pool) return;
    const tokenInAddress = toLower(leg.tokenIn.address);
    if (!tokenInAddress) return;
    if (toLower(pool.tokenA.address) === tokenInAddress) {
      edges.push({ pool, tokenIn: pool.tokenA, tokenOut: pool.tokenB });
    } else if (toLower(pool.tokenB.address) === tokenInAddress) {
      edges.push({ pool, tokenIn: pool.tokenB, tokenOut: pool.tokenA });
    }
  });
  return edges;
};

const routerAddress = "0x91e24d4E9CbF443E4D00E35edB61be763499533c";

export const SwapCard: React.FC = () => {
  const account = useSelectedAccount();
  const { tokens: walletTokens, isLoading: walletTokensLoading } = useWalletTokens(account);
  const { allowances } = useWalletAllowances(account);
  const poolsQuery = useSwapPools();
  const pools = poolsQuery.data ?? [];
  const registryQuery = useSwapRegistryTokens(true);
  const registryTokens = registryQuery.data ?? [];
  const { publish } = useToast();

  const tokenInId = useSwapStore((state) => state.tokenInId);
  const tokenOutId = useSwapStore((state) => state.tokenOutId);
  const slippageBps = useSwapStore((state) => state.slippageBps);
  const ttlSeconds = useSwapStore((state) => state.ttlSeconds);
  const expertMode = useSwapStore((state) => state.expertMode);
  const lastMode = useSwapStore((state) => state.lastMode);
  const setTokenIn = useSwapStore((state) => state.setTokenIn);
  const setTokenOut = useSwapStore((state) => state.setTokenOut);
  const swapTokens = useSwapStore((state) => state.swapTokens);
  const setSlippage = useSwapStore((state) => state.setSlippage);
  const setTtl = useSwapStore((state) => state.setTtl);
  const setExpertMode = useSwapStore((state) => state.setExpertMode);
  const setLastMode = useSwapStore((state) => state.setLastMode);

  const [tradeType, setTradeType] = React.useState<TradeType>(lastMode);
  const [amountIn, setAmountIn] = React.useState("");
  const [amountOut, setAmountOut] = React.useState("");

  React.useEffect(() => {
    setTradeType(lastMode);
  }, [lastMode]);

  const walletTokenMap = React.useMemo(() => {
    const map = new Map<string, WalletToken>();
    walletTokens.forEach((token) => {
      const key = (token.address ?? token.id).toLowerCase();
      map.set(key, token);
    });
    return map;
  }, [walletTokens]);

  const poolTokenMap = React.useMemo(() => {
    const map = new Map<string, WalletToken>();
    pools.forEach((pool) => {
      [pool.tokenA, pool.tokenB].forEach((token) => {
        const key = (token.address ?? token.id).toLowerCase();
        if (!key || map.has(key)) return;
        const walletMatch = walletTokenMap.get(key);
        if (walletMatch) {
          map.set(key, walletMatch);
          return;
        }
        map.set(key, {
          id: token.address ?? token.id,
          symbol: token.symbol,
          name: token.name,
          decimals: token.decimals,
          chainId: token.chainId,
          address: token.address,
          iconUrl: token.iconUrl,
          tags: Array.isArray(token.tags) ? [...token.tags] : [],
          isNative: Boolean(token.isNative),
          verified: Boolean(token.verified),
          imported: true,
          balance: "0",
        });
      });
    });
    return map;
  }, [pools, walletTokenMap]);

  const availableTokens = React.useMemo(() => {
    const map = new Map<string, WalletToken>();
    walletTokens.forEach((token) => {
      const key = (token.address ?? token.id).toLowerCase();
      map.set(key, token);
    });
    registryTokens.forEach((token) => {
      const key = (token.address ?? token.id).toLowerCase();
      if (!map.has(key)) {
        map.set(key, token);
      }
    });
    poolTokenMap.forEach((token, key) => {
      if (!map.has(key)) {
        map.set(key, token);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.symbol.localeCompare(b.symbol));
  }, [walletTokens, poolTokenMap, registryTokens]);

  const selectedTokenIn = React.useMemo(() => {
    if (!availableTokens.length) return undefined;
    const found = availableTokens.find((item) => item.id === tokenInId);
    return found ?? availableTokens[0];
  }, [availableTokens, tokenInId]);

  const selectedTokenOut = React.useMemo(() => {
    if (!availableTokens.length) return undefined;
    if (selectedTokenIn) {
      const explicit = availableTokens.find((item) => item.id === tokenOutId && item.id !== selectedTokenIn.id);
      if (explicit) return explicit;
    }
    return availableTokens.find((item) => item.id !== selectedTokenIn?.id);
  }, [availableTokens, tokenOutId, selectedTokenIn]);

  React.useEffect(() => {
    if (!availableTokens.length) return;
    const [first] = availableTokens;
    if (!first) return;

    if (!tokenInId) {
      setTokenIn(first.id);
    }

    const fallback = availableTokens.find((token) => token.id !== (tokenInId ?? first.id));

    if ((!tokenOutId || tokenOutId === (tokenInId ?? first.id)) && fallback) {
      setTokenOut(fallback.id);
    }
  }, [availableTokens, tokenInId, tokenOutId, setTokenIn, setTokenOut]);

  React.useEffect(() => {
    setAmountIn('');
    setAmountOut('');
  }, [selectedTokenIn?.id, selectedTokenOut?.id, tradeType]);

  const quoteQuery = useSwapQuote({
    account,
    tokenIn: selectedTokenIn,
    tokenOut: selectedTokenOut,
    amount: tradeType === "exactIn" ? amountIn : amountOut,
    tradeType,
    slippageBps,
    ttlSeconds,
    pools,
    enabled:
      Boolean(account && selectedTokenIn && selectedTokenOut) &&
      !isZero(tradeType === "exactIn" ? amountIn : amountOut),
  });

  React.useEffect(() => {
    if (!quoteQuery.data) return;
    if (tradeType === "exactIn") {
      if (quoteQuery.data.amountOut !== undefined && quoteQuery.data.amountOut !== amountOut) {
        setAmountOut(quoteQuery.data.amountOut);
      }
    } else {
      if (quoteQuery.data.amountIn !== undefined && quoteQuery.data.amountIn !== amountIn) {
        setAmountIn(quoteQuery.data.amountIn);
      }
    }
  }, [quoteQuery.data, tradeType, amountIn, amountOut]);

  const approveMutation = useApproveSwapToken();
  const executeMutation = useExecuteSwap();

  const toggleTradeType = React.useCallback(() => {
    setTradeType((prev) => {
      const next = prev === "exactIn" ? "exactOut" : "exactIn";
      setLastMode(next);
      return next;
    });
  }, [setLastMode]);

  const handleSubmit = async () => {
    if (!account || !selectedTokenIn || !selectedTokenOut || !quoteQuery.data) {
      publish({ title: "Missing swap context", variant: "warning" });
      return;
    }
    try {
      const routeEdges = buildEdgesFromQuote(quoteQuery.data, pools);
      if (routeEdges.length === 0) {
        throw new Error("Unable to resolve swap route");
      }
      await executeMutation.mutateAsync({
        account,
        quote: quoteQuery.data,
        route: routeEdges,
        tradeType,
        tokenIn: selectedTokenIn,
        tokenOut: selectedTokenOut,
      });
      console.info('[analytics] swap_submitted', {
        tradeType,
        tokenIn: selectedTokenIn.symbol,
        tokenOut: selectedTokenOut.symbol,
        amountIn: quoteQuery.data.amountIn,
        amountOut: quoteQuery.data.amountOut,
      });
      publish({ title: "Swap submitted", description: "Track progress in your wallet", variant: "success" });
      if (tradeType === "exactIn") {
        setAmountIn('');
      } else {
        setAmountOut('');
      }
    } catch (error) {
      publish({
        title: "Swap failed",
        description: error instanceof Error ? error.message : String(error),
        variant: "danger",
      });
    }
  };

  const allowanceRequirement = useSwapAllowanceRequirement(
    account,
    selectedTokenIn,
    tradeType === "exactIn" ? amountIn : quoteQuery.data?.amountIn ?? amountIn,
    tradeType,
  );
  const requiredAmount = allowanceRequirement?.amountNeeded ?? (tradeType === "exactIn" ? amountIn : quoteQuery.data?.amountIn ?? amountIn);

  const allowanceEntry = React.useMemo(() => {
    if (!selectedTokenIn || selectedTokenIn.isNative) return undefined;
    const tokenKey = toLower(selectedTokenIn.address ?? selectedTokenIn.id);
    return allowances.find(
      (item) =>
        toLower(item.spender) === toLower(routerAddress) &&
        toLower(item.token.address ?? item.token.id) === tokenKey,
    );
  }, [allowances, selectedTokenIn]);

  const needsApproval = React.useMemo(() => {
    if (!selectedTokenIn || selectedTokenIn.isNative) return false;
    if (!allowanceRequirement) return false;
    try {
      const decimals = selectedTokenIn.decimals;
      const required = parseUnits((allowanceRequirement.amountNeeded || "0") as `${string}`, decimals);
      const current = parseUnits((allowanceEntry?.amount ?? "0") as `${string}`, decimals);
      return current < required;
    } catch (error) {
      console.warn("[swap] Unable to compare allowance", error);
      return true;
    }
  }, [selectedTokenIn, allowanceRequirement, allowanceEntry]);

  const handleApprove = async () => {
    if (!account || !selectedTokenIn) return;
    try {
      await approveMutation.mutateAsync({ account, token: selectedTokenIn, amount: requiredAmount || "0" });
      publish({ title: "Approval submitted", variant: "success" });
    } catch (error) {
      publish({
        title: "Approve failed",
        description: error instanceof Error ? error.message : String(error),
        variant: "danger",
      });
    }
  };

  const handleSwapTokens = () => {
    if (!selectedTokenIn || !selectedTokenOut) return;
    swapTokens();
    setAmountIn(amountOut);
    setAmountOut(amountIn);
  };

  const tokensLoading = (walletTokensLoading || registryQuery.isLoading) && availableTokens.length === 0;

  const isBusy = quoteQuery.isFetching || poolsQuery.isLoading;
  const disableSwap =
    !account ||
    !selectedTokenIn ||
    !selectedTokenOut ||
    isZero(tradeType === "exactIn" ? amountIn : amountOut) ||
    needsApproval ||
    executeMutation.isPending ||
    !quoteQuery.data;

  return (
    <Card className="border-border/60 bg-reef-radiance/70 text-foreground">
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle className="text-2xl font-semibold">Swap</CardTitle>
          <p className="text-sm text-muted-foreground">
            {account ? `Trading as ${account.name ?? account.address}` : 'Connect Reef wallet to start swapping'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={toggleTradeType}>
            Mode: {tradeType === "exactIn" ? "Exact in" : "Exact out"}
          </Button>
          <SettingsSheet
            slippageBps={slippageBps}
            ttlSeconds={ttlSeconds}
            expertMode={expertMode}
            onSlippageChange={setSlippage}
            onTtlChange={setTtl}
            onExpertModeChange={setExpertMode}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4 rounded-2xl border border-border/50 bg-background/70 p-4 shadow-inner">
          <TokenSelector
            label="You pay"
            tokens={availableTokens}
            selected={selectedTokenIn}
            onSelect={(token: WalletToken) => setTokenIn(token.id)}
            disabled={tokensLoading}
          />
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-wide text-muted-foreground">Amount</label>
            <Input
              type="number"
              min="0"
              step="any"
              value={amountIn}
              onChange={(event) => {
                setAmountIn(event.target.value);
                if (tradeType !== "exactIn") {
                  setTradeType("exactIn");
                  setLastMode("exactIn");
                }
              }}
              disabled={tradeType === "exactOut"}
            />
          </div>
        </div>

        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={handleSwapTokens} disabled={!selectedTokenIn || !selectedTokenOut}>
            Switch tokens
          </Button>
        </div>

        <div className="space-y-4 rounded-2xl border border-border/50 bg-background/70 p-4 shadow-inner">
          <TokenSelector
            label="You receive"
            tokens={availableTokens.filter((token) => token.id !== selectedTokenIn?.id)}
            selected={selectedTokenOut}
            onSelect={(token: WalletToken) => setTokenOut(token.id)}
            disabled={tokensLoading}
          />
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-wide text-muted-foreground">Amount</label>
            <Input
              type="number"
              min="0"
              step="any"
              value={amountOut}
              onChange={(event) => {
                setAmountOut(event.target.value);
                if (tradeType !== "exactOut") {
                  setTradeType("exactOut");
                  setLastMode("exactOut");
                }
              }}
              disabled={tradeType === "exactIn"}
            />
          </div>
        </div>

        <RouteDetails quote={quoteQuery.data} isLoading={isBusy} tradeType={tradeType} />
        {quoteQuery.data && quoteQuery.data.priceImpactBps > 500 ? (
          <p className="text-sm text-danger">
            High price impact detected. Review your trade or increase slippage carefully.
          </p>
        ) : null}

        <div className="space-y-3">
          <ApproveButton needsApproval={needsApproval} onApprove={handleApprove} isPending={approveMutation.isPending} />
          <Button variant="primary" size="lg" className="w-full" onClick={handleSubmit} disabled={disableSwap} loading={executeMutation.isPending}>
            {executeMutation.isPending ? "Submitting..." : needsApproval ? "Approve required" : "Swap"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
