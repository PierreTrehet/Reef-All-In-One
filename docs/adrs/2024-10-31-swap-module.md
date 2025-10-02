# ADR: Swap Module Architecture (Milestone M3)

- Status: Accepted
- Date: 2024-10-31
- Spec Reference: Spec §3.2 Swap Module

## Context

Milestone M3 requires a non-custodial swap experience that reuses wallet state, tolerates indexer outages, and executes via the Reefswap router. The SDK previously handled wallet accounts only; no shared routing utilities or swap storage existed, and the web app lacked swap-specific UI and analytics hooks.

## Decision

1. **SDK swap package**
   - Added `swap/constants`, `swap/state`, `swap/utils`, `swap/client`, and `swap/hooks` within `@ra1o/sdk`.
   - Pools are fetched from the Reefscan GraphQL endpoint with fallback sample pools to satisfy offline flows. Constant-product routing supports up to three hops with price-impact calculations and slippage handling.
   - Swap settings (`tokenIn`, `tokenOut`, slippage BPS, TTL, expert mode) persist via the shared `createPersistedStore` helper.
   - Execution integrates with `ReefswapV2Router02` including native wrap/unwrap helpers and ERC-20 approvals. Vitest coverage locks the routing behaviour against regressions.

2. **Web swap surface**
   - Introduced `SwapCard` plus modular subcomponents (`TokenSelector`, `SettingsSheet`, `RouteDetails`, `ApproveButton`) under `apps/web/src/components/swap`.
   - Added `/swap` app route that composes wallet state, pools, quotes, allowances, and analytics emission (`swap_submitted`).
   - Integrated price-impact warnings, approval gating, token flip, and persisted settings aligned with Spec §3.2.2 requirements.

3. **Tooling**
   - Enabled Vitest in `@ra1o/sdk` with a dedicated configuration and CI-friendly script so `yarn test:unit` exercises routing maths.

## Consequences

- Swap functionality now reuses wallet runtime data and can degrade gracefully when pools cannot be fetched (fallback pools keep UI operable).
- Future modules (staking/bridge) can mirror the state + client pattern established here.
- Additional work: production pool metadata should replace the fallback set once endpoints stabilise; Playwright coverage will be added alongside broader e2e scaffolding in later milestones.
