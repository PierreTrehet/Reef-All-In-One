import { describe, it, expect } from "vitest";
import { buildSwapQuote, findBestRoute, computeAllowanceRequirement } from "./utils";
import { FALLBACK_POOLS, FALLBACK_TOKENS } from "./constants";
import type { WalletToken, WalletAccount } from "@ra1o/types";

const toWalletToken = (token: typeof FALLBACK_TOKENS.reef): WalletToken => ({
  id: token.id,
  symbol: token.symbol,
  name: token.name,
  decimals: token.decimals,
  chainId: token.chainId,
  address: token.isNative ? undefined : token.address,
  iconUrl: token.iconUrl,
  tags: token.tags,
  isNative: Boolean(token.isNative),
  verified: Boolean(token.verified),
  balance: "1000000",
  fiatValue: undefined,
  imported: false,
});

describe("swap utils", () => {
  const reef = toWalletToken(FALLBACK_TOKENS.reef);
  const rusd = toWalletToken(FALLBACK_TOKENS.rusd);
  const usdc = toWalletToken(FALLBACK_TOKENS.usdc);
  const account: WalletAccount = {
    id: "account-1",
    address: "0x0000000000000000000000000000000000000001",
    evmAddress: "0x0000000000000000000000000000000000000001",
    type: "evm",
    balances: [],
  };

  it("builds a direct quote for exact in trades", () => {
    const quote = buildSwapQuote({
      tokenIn: reef,
      tokenOut: rusd,
      amount: "100",
      tradeType: "exactIn",
      slippageBps: 50,
      ttlSeconds: 300,
      pools: FALLBACK_POOLS,
    });
    expect(quote).toBeDefined();
    expect(quote?.route).toHaveLength(1);
    expect(Number(quote?.amountOut ?? 0)).toBeGreaterThan(0);
    expect(quote?.priceImpactBps).toBeLessThan(1000);
  });

  it("finds a multi-hop route when direct pool missing", () => {
    const best = findBestRoute({
      tokenIn: reef,
      tokenOut: usdc,
      amount: "50",
      tradeType: "exactIn",
      slippageBps: 50,
      ttlSeconds: 300,
      pools: FALLBACK_POOLS,
    });
    expect(best).toBeDefined();
    expect(best?.route).toHaveLength(2);
    expect(best?.amountOut).toBeGreaterThan(0n);
  });

  it("computes allowance requirement for token trades", () => {
    const requirement = computeAllowanceRequirement({ account, token: rusd, amount: "250", tradeType: "exactIn" }, "0xrouter");
    expect(requirement).toBeDefined();
    expect(requirement?.amountNeeded).toBe("250");
  });

  it("skips allowance when native token used", () => {
    const requirement = computeAllowanceRequirement({ account, token: reef, amount: "10", tradeType: "exactIn" }, "0xrouter");
    expect(requirement).toBeUndefined();
  });
});
