import type { SwapAllowanceRequirement, SwapLeg, SwapQuote, Token, WalletToken } from "@ra1o/types";
import { formatUnits, parseUnits } from "viem";
import { BPS_DENOMINATOR, DEFAULT_SWAP_FEE_BPS, WRAPPED_REEF_ADDRESS, MAX_ROUTE_LENGTH } from "./constants";
import type {
  SwapEdge,
  SwapPool,
  SwapQuoteContext,
  SwapRouteResult,
  SwapToken,
  TradeType,
  AllowanceCheckContext,
} from "./types";

const ZERO = 0n;

export const normalizeAddress = (value?: string | null) => {
  if (!value) return undefined;
  return value.toLowerCase();
};

export const addressesEqual = (a?: string | null, b?: string | null) => {
  return normalizeAddress(a) === normalizeAddress(b);
};

export const resolveTokenAddress = (token?: { address?: string; isNative?: boolean }) => {
  if (!token) return undefined;
  if (token.address) return normalizeAddress(token.address);
  if (token.isNative) return normalizeAddress(WRAPPED_REEF_ADDRESS);
  return undefined;
};

const toTokenSchema = (token: SwapToken): Token => ({
  id: token.id,
  symbol: token.symbol,
  name: token.name,
  decimals: token.decimals,
  chainId: token.chainId,
  address: token.address,
  iconUrl: token.iconUrl,
  tags: token.tags ?? [],
  isNative: token.isNative ?? false,
  verified: token.verified ?? false,
});

export const toSwapTokenFromWallet = (token: WalletToken): SwapToken | undefined => {
  const address = resolveTokenAddress(token);
  if (!address) return undefined;
  return {
    id: token.id,
    address,
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals,
    chainId: token.chainId,
    iconUrl: token.iconUrl,
    tags: token.tags ?? [],
    isNative: token.isNative,
    verified: token.verified,
  };
};

const parseAmount = (value: string | undefined, decimals: number): bigint => {
  if (!value) return ZERO;
  try {
    const trimmed = value.trim();
    if (!trimmed) return ZERO;
    return parseUnits(trimmed as `${string}`, decimals);
  } catch (error) {
    console.warn("[swap] Unable to parse amount", value, error);
    return ZERO;
  }
};

const formatAmount = (value: bigint, decimals: number): string => {
  try {
    return formatUnits(value, decimals);
  } catch (error) {
    console.warn("[swap] Unable to format amount", value, error);
    return "0";
  }
};

const getReservesForEdge = (edge: SwapEdge): [bigint, bigint] => {
  if (addressesEqual(edge.tokenIn.address, edge.pool.tokenA.address)) {
    return [edge.pool.reserveA, edge.pool.reserveB];
  }
  return [edge.pool.reserveB, edge.pool.reserveA];
};

const getAmountOut = (amountIn: bigint, reserveIn: bigint, reserveOut: bigint, feeBps: number) => {
  if (amountIn <= ZERO || reserveIn <= ZERO || reserveOut <= ZERO) return ZERO;
  const fee = BigInt(feeBps);
  const amountInWithFee = (amountIn * (BPS_DENOMINATOR - fee)) / BPS_DENOMINATOR;
  const numerator = amountInWithFee * reserveOut;
  const denominator = reserveIn + amountInWithFee;
  if (denominator === ZERO) return ZERO;
  return numerator / denominator;
};

const getAmountIn = (amountOut: bigint, reserveIn: bigint, reserveOut: bigint, feeBps: number) => {
  if (amountOut <= ZERO || reserveIn <= ZERO || reserveOut <= amountOut) return ZERO;
  const fee = BigInt(feeBps);
  const numerator = reserveIn * amountOut * BPS_DENOMINATOR;
  const denominator = (reserveOut - amountOut) * (BPS_DENOMINATOR - fee);
  if (denominator <= ZERO) return ZERO;
  return numerator / denominator + 1n;
};

const computeFeeRetention = (route: SwapEdge[]) => {
  return route.reduce((acc, edge) => {
    const fee = BigInt(edge.pool.feeBps ?? DEFAULT_SWAP_FEE_BPS);
    const retained = Number(BPS_DENOMINATOR - fee) / Number(BPS_DENOMINATOR);
    return acc * retained;
  }, 1);
};

const computeMidPriceRatio = (route: SwapEdge[]) => {
  return route.reduce((acc, edge) => {
    const [reserveIn, reserveOut] = getReservesForEdge(edge);
    const inHuman = Number(formatAmount(reserveIn, edge.tokenIn.decimals));
    const outHuman = Number(formatAmount(reserveOut, edge.tokenOut.decimals));
    if (inHuman <= 0 || outHuman <= 0) {
      return acc;
    }
    return acc * (outHuman / inHuman);
  }, 1);
};

const buildLegsFromAmounts = (route: SwapEdge[], amountsIn: bigint[], amountsOut: bigint[]): SwapLeg[] => {
  return route.map((edge, index) => ({
    poolId: edge.pool.address,
    tokenIn: toTokenSchema(edge.tokenIn),
    tokenOut: toTokenSchema(edge.tokenOut),
    amountIn: formatAmount(amountsIn[index], edge.tokenIn.decimals),
    amountOut: formatAmount(amountsOut[index], edge.tokenOut.decimals),
  }));
};

const evaluateExactInRoute = (route: SwapEdge[], amountInRaw: bigint): SwapRouteResult | undefined => {
  if (route.length === 0) return undefined;
  const amountsIn: bigint[] = [];
  const amountsOut: bigint[] = [];
  let runningAmount = amountInRaw;

  for (const edge of route) {
    const [reserveIn, reserveOut] = getReservesForEdge(edge);
    const nextAmount = getAmountOut(runningAmount, reserveIn, reserveOut, edge.pool.feeBps ?? DEFAULT_SWAP_FEE_BPS);
    if (nextAmount <= ZERO) {
      return undefined;
    }
    amountsIn.push(runningAmount);
    amountsOut.push(nextAmount);
    runningAmount = nextAmount;
  }

  const finalAmountOut = runningAmount;
  const legs = buildLegsFromAmounts(route, amountsIn, amountsOut);

  const amountInHuman = Number(formatAmount(amountInRaw, route[0].tokenIn.decimals));
  const amountOutHuman = Number(formatAmount(finalAmountOut, route.at(-1)!.tokenOut.decimals));
  const priceRatio = computeMidPriceRatio(route);
  const expectedOutHuman = amountInHuman * priceRatio;
  const priceImpactFraction = expectedOutHuman > 0 ? Math.max(0, (expectedOutHuman - amountOutHuman) / expectedOutHuman) : 0;
  const priceImpactBps = Math.round(priceImpactFraction * 10_000);

  const feeRetention = computeFeeRetention(route);
  const totalFeeFraction = Math.max(0, 1 - feeRetention);
  const estimatedFeeHuman = amountInHuman * totalFeeFraction;
  const estimatedFee = estimatedFeeHuman.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");

  return {
    route,
    amountIn: amountInRaw,
    amountOut: finalAmountOut,
    legs,
    priceImpactBps,
    estimatedFee,
  };
};

const evaluateExactOutRoute = (route: SwapEdge[], amountOutDesired: bigint): SwapRouteResult | undefined => {
  if (route.length === 0) return undefined;
  const reversed = [...route].reverse();
  const requiredInputs: bigint[] = new Array(route.length);
  let runningAmount = amountOutDesired;

  for (let index = 0; index < reversed.length; index += 1) {
    const edge = reversed[index];
    const [reserveIn, reserveOut] = getReservesForEdge(edge);
    const requiredIn = getAmountIn(runningAmount, reserveIn, reserveOut, edge.pool.feeBps ?? DEFAULT_SWAP_FEE_BPS);
    if (requiredIn <= ZERO) {
      return undefined;
    }
    const writeIndex = route.length - index - 1;
    requiredInputs[writeIndex] = requiredIn;
    runningAmount = requiredIn;
  }

  const amountsIn: bigint[] = [];
  const amountsOut: bigint[] = [];
  let forwardAmount = requiredInputs[0];
  for (let i = 0; i < route.length; i += 1) {
    const edge = route[i];
    const [reserveIn, reserveOut] = getReservesForEdge(edge);
    const output = getAmountOut(forwardAmount, reserveIn, reserveOut, edge.pool.feeBps ?? DEFAULT_SWAP_FEE_BPS);
    amountsIn.push(forwardAmount);
    amountsOut.push(output);
    forwardAmount = output;
  }

  const finalAmountOut = amountsOut.at(-1) ?? ZERO;
  if (finalAmountOut <= ZERO) {
    return undefined;
  }

  const legs = buildLegsFromAmounts(route, amountsIn, amountsOut);

  const amountInHuman = Number(formatAmount(requiredInputs[0], route[0].tokenIn.decimals));
  const amountOutHuman = Number(formatAmount(amountOutDesired, route.at(-1)!.tokenOut.decimals));
  const priceRatio = computeMidPriceRatio(route);
  const expectedInHuman = priceRatio > 0 ? amountOutHuman / priceRatio : 0;
  const priceImpactFraction = amountInHuman > 0 ? Math.max(0, (amountInHuman - expectedInHuman) / amountInHuman) : 0;
  const priceImpactBps = Math.round(priceImpactFraction * 10_000);

  const feeRetention = computeFeeRetention(route);
  const totalFeeFraction = Math.max(0, 1 - feeRetention);
  const estimatedFeeHuman = amountInHuman * totalFeeFraction;
  const estimatedFee = estimatedFeeHuman.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");

  return {
    route,
    amountIn: requiredInputs[0],
    amountOut: amountOutDesired,
    legs,
    priceImpactBps,
    estimatedFee,
  };
};

export const buildEdges = (pools: SwapPool[]): Map<string, SwapEdge[]> => {
  const map = new Map<string, SwapEdge[]>();
  const addEdge = (tokenIn: SwapToken, tokenOut: SwapToken, pool: SwapPool) => {
    const key = normalizeAddress(tokenIn.address);
    if (!key) return;
    const list = map.get(key) ?? [];
    list.push({ pool, tokenIn, tokenOut });
    map.set(key, list);
  };

  pools.forEach((pool) => {
    addEdge(pool.tokenA, pool.tokenB, pool);
    addEdge(pool.tokenB, pool.tokenA, pool);
  });

  return map;
};

const enumerateRoutes = (
  start: string,
  target: string,
  edges: Map<string, SwapEdge[]>,
  maxLength: number,
) => {
  const normalizedTarget = normalizeAddress(target);
  const stack: { token: string; route: SwapEdge[]; usedPools: Set<string> }[] = [];
  stack.push({ token: start, route: [], usedPools: new Set() });

  const results: SwapEdge[][] = [];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) break;
    const candidates = edges.get(current.token) ?? [];
    for (const edge of candidates) {
      if (current.usedPools.has(edge.pool.id)) continue;
      const nextToken = normalizeAddress(edge.tokenOut.address);
      if (!nextToken) continue;
      const nextRoute = [...current.route, edge];
      if (nextToken === normalizedTarget) {
        results.push(nextRoute);
        continue;
      }
      if (nextRoute.length >= maxLength) continue;
      const nextUsed = new Set(current.usedPools);
      nextUsed.add(edge.pool.id);
      stack.push({ token: nextToken, route: nextRoute, usedPools: nextUsed });
    }
  }

  return results;
};

const isSameTokenSelection = (tokenA?: WalletToken, tokenB?: WalletToken) => {
  if (!tokenA || !tokenB) return false;
  const addrA = resolveTokenAddress(tokenA);
  const addrB = resolveTokenAddress(tokenB);
  return addrA && addrB && addrA === addrB;
};

export const getAllowanceRequirement = (
  ctx: AllowanceCheckContext,
  spender: string,
): SwapAllowanceRequirement | undefined => {
  const address = resolveTokenAddress(ctx.token);
  if (!ctx.account || !ctx.token || !address) return undefined;
  if (ctx.token.isNative) return undefined;
  const amountRaw = parseAmount(ctx.amount, ctx.token.decimals);
  if (amountRaw === ZERO) return undefined;
  return {
    spender,
    token: {
      id: ctx.token.id,
      symbol: ctx.token.symbol,
      name: ctx.token.name,
      decimals: ctx.token.decimals,
      chainId: ctx.token.chainId,
      address: address,
      iconUrl: ctx.token.iconUrl,
      tags: ctx.token.tags ?? [],
      isNative: ctx.token.isNative ?? false,
      verified: ctx.token.verified ?? false,
    },
    amountNeeded: formatAmount(amountRaw, ctx.token.decimals),
  };
};

export const findBestRoute = (context: SwapQuoteContext): SwapRouteResult | undefined => {
  if (!context.tokenIn || !context.tokenOut) return undefined;
  if (isSameTokenSelection(context.tokenIn, context.tokenOut)) return undefined;
  const tokenIn = toSwapTokenFromWallet(context.tokenIn);
  const tokenOut = toSwapTokenFromWallet(context.tokenOut);
  if (!tokenIn || !tokenOut) return undefined;

  const startAddress = normalizeAddress(tokenIn.address);
  const targetAddress = normalizeAddress(tokenOut.address);
  if (!startAddress || !targetAddress) return undefined;

  const edges = buildEdges(context.pools);
  const routes = enumerateRoutes(startAddress, targetAddress, edges, MAX_ROUTE_LENGTH);
  if (routes.length === 0) return undefined;

  const amountRaw = context.tradeType === "exactIn"
    ? parseAmount(context.amount, tokenIn.decimals)
    : parseAmount(context.amount, tokenOut.decimals);
  if (amountRaw <= ZERO) return undefined;

  const evaluated: SwapRouteResult[] = [];
  for (const route of routes) {
    const result = context.tradeType === "exactIn"
      ? evaluateExactInRoute(route, amountRaw)
      : evaluateExactOutRoute(route, amountRaw);
    if (result) {
      evaluated.push(result);
    }
  }

  if (evaluated.length === 0) return undefined;

  const sorted = context.tradeType === "exactIn"
    ? evaluated.sort((a, b) => (b.amountOut > a.amountOut ? 1 : -1))
    : evaluated.sort((a, b) => (a.amountIn > b.amountIn ? 1 : -1));

  return sorted[0];
};

export const buildSwapQuote = (context: SwapQuoteContext): SwapQuote | undefined => {
  const best = findBestRoute(context);
  if (!best) return undefined;
  const tokenIn = toSwapTokenFromWallet(context.tokenIn!);
  const tokenOut = toSwapTokenFromWallet(context.tokenOut!);
  if (!tokenIn || !tokenOut) return undefined;

  const amountIn = formatAmount(best.amountIn, tokenIn.decimals);
  const amountOut = formatAmount(best.amountOut, tokenOut.decimals);

  const expiresAt = new Date((context.now?.() ?? Date.now()) + context.ttlSeconds * 1000);

  return {
    route: best.legs,
    amountIn,
    amountOut,
    priceImpactBps: best.priceImpactBps,
    estimatedFee: best.estimatedFee || formatAmount(best.amountIn - best.amountIn, tokenIn.decimals),
    slippageBps: context.slippageBps,
    expiresAt,
  };
};

export const needsWrapAction = (token?: WalletToken) => {
  if (!token) return false;
  return token.isNative && !token.address;
};

export const isWrapPair = (input?: WalletToken, output?: WalletToken) => {
  if (!input || !output) return false;
  if (!input.isNative && !output.isNative) return false;
  const inputAddress = resolveTokenAddress(input);
  const outputAddress = resolveTokenAddress(output);
  if (!input.isNative && output.isNative) {
    return addressesEqual(inputAddress, outputAddress);
  }
  if (input.isNative && !output.isNative) {
    return addressesEqual(inputAddress, outputAddress);
  }
  return false;
};

export const computeWrapAllowance = (
  ctx: AllowanceCheckContext,
  spender: string,
): SwapAllowanceRequirement | undefined => {
  if (!ctx.token || ctx.token.isNative) return undefined;
  return getAllowanceRequirement(ctx, spender);
};

export const computeSlippageAdjustedAmount = (value: string, decimals: number, slippageBps: number, type: TradeType) => {
  const raw = parseAmount(value, decimals);
  if (raw <= ZERO) return "0";
  const slippage = BigInt(slippageBps ?? 0);
  if (slippage <= ZERO) return formatAmount(raw, decimals);
  if (type === "exactIn") {
    const factor = (BPS_DENOMINATOR - slippage) > 0n ? (BPS_DENOMINATOR - slippage) : BPS_DENOMINATOR;
    const adjusted = (raw * factor) / BPS_DENOMINATOR;
    return formatAmount(adjusted, decimals);
  }
  const adjusted = (raw * (BPS_DENOMINATOR + slippage)) / BPS_DENOMINATOR;
  return formatAmount(adjusted, decimals);
};

export const computeAllowanceRequirement = (
  ctx: AllowanceCheckContext,
  spender: string,
): SwapAllowanceRequirement | undefined => {
  return getAllowanceRequirement(ctx, spender);
};
