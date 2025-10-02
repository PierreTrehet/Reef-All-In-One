# RA1O Delivery Playbook

## Mission
Reef All-in-One (RA1O) must centralise wallet, swap, staking, bridge, explorer, analytics, app store and social features for Reefchain into a single Next.js 14 dApp. Delivery follows the product specification provided on 2024-xx-xx and focuses on the web application first.

## Guiding Principles
- Non-custodial: never handle private keys; integrations rely on Reef Wallet Extension and EVM provider.
- UX cohesion: follow the "Reef Radiance" theme, shadcn/ui overrides, and accessibility AA.
- Reliability: implement fallback strategies for RPC/indexer outages and clear error messaging.
- Quality gate: lint, typecheck, unit + e2e tests pass before merge; coverage goal ≥80% on SDK/apps/web.
- Documentation first: update feature ADRs, READMEs, and changelog per milestone.

## Delivery Milestones & Key Outcomes
Each milestone completes with tests, documentation, and deployment preview. Dependencies flow top-to-bottom.

### M0 — Repo Foundations & Tooling
1. Switch to Turborepo layout (`apps/`, `packages/`) with Yarn 4.9.2 + node-modules linker.
2. Configure shared `packages/config` (ESLint, TS, Tailwind, Jest/Vitest, Playwright) and base `packages/ui`, `packages/types`, `packages/testing` skeletons.
3. Add CI workflows (lint, typecheck, unit, e2e, build) and Husky/commitlint hooks.
4. Integrate Sentry, .env schema validation (Zod), runtime config guards, and secrets management guidelines.

### M1 — Design System & Core SDK Infrastructure
1. Implement Reef Radiance theme (`theme.css`, Tailwind extensions, shadcn overrides) and base UI kit components (Button, Card, Input, Tabs, StatTile, TokenChip, Hero, Toasts).
2. Define core types in `packages/types` (token, wallet, tx, swap, staking, bridge, store, analytics, explorer, social) with Zod schemas.
3. Scaffold `packages/sdk` with shared utils (React Query clients, provider failover, fetch wrappers, local storage, i18n helpers).
4. Set up React Query + Zustand providers, i18n plumbing (next-intl), layout shell, navigation, and theme application in `apps/web`.

### M2 — Wallet Module (Spec 3.1)
1. SDK: provider, accounts, balances, tokens allowlist/import, tx builder, history, allowances (React Query + viem integrations).
2. UI pages `/wallet`, `/wallet/send`, `/wallet/receive`, `/wallet/history` with modular components and toasts.
3. React Query caching, error states, SS58↔EVM conversion, local persistence for imports.
4. Tests: SDK unit coverage, UI component tests, Playwright flows (connect, send, receive, import, revoke allowance).

### M3 — Swap Module (Spec 3.2)
1. SDK swap folder (pairs discovery, routing, quotes, approvals, transaction execution, wrap/unwrap).
2. UI `/swap` (SwapCard, TokenSelector, SettingsSheet, RouteDetails, ApproveButton) with advanced warnings.
3. Integrations with wallet state, price feeds, analytics events; persist slippage/TTL settings.
4. Tests: routing heuristics, quote maths, approvals, Playwright e2e (exactIn/out, permit fallback, high impact).

### M4 — Staking Module (Spec 3.3)
1. SDK staking constants, validators, account state, actions, rewards, history.
2. UI: `/staking`, `/staking/validators`, `/staking/validator/[id]`, `/staking/my` plus dialogs (Wizard, Unbond, Rebond, Withdraw, Rewards).
3. Implement timers, APR estimation, ED safeguards, Sentry breadcrumbs.
4. Tests: unit for APR/timers/validators filters, Playwright wizard & actions scenarios.

### M5 — Bridge Vialabs Module (Spec 3.4)
1. SDK bridge (API client, tokens mapping, quotes, orders, source wallet interactions, target tracking, webhook handler).
2. UI `/bridge` wizard + `/bridge/history`; Next.js API routes for quote/orders & webhook verification.
3. Dual-wallet orchestration (MetaMask/WalletConnect vs Reef), persistence/resume flows, compliance banners.
4. Tests: webhook HMAC, amount rules, quotes TTL, e2e bridging success/failure/resume flows.

### M6 — App Store Module (Spec 3.5)
1. SDK store (search, submit, review, metrics, contracts allowlist) and required BFF endpoints.
2. UI `/store`, `/store/app/[slug]`, `/store/submit`, `/store/review/[id]` with filters, submit wizard, mod tools.
3. Asset upload + scanning pipeline, verification workflows (DNS/signature), analytics counters.
4. Tests: schema validations, search scoring, submission/review e2e with mocks.

### M7 — Analytics Module (Spec 3.6)
1. SDK analytics (network, DeFi, bridge, portfolio) with caching and fallbacks.
2. API routes `/api/stats/*` (public + private portfolio) with CSV export util.
3. UI `/stats` dashboards, charts, tables, time range picker, portfolio view integration.
4. Tests: aggregation correctness, fallback banners, Playwright navigation & exports.

### M8 — Explorer Module (Spec 3.7)
1. SDK explorer (search parsing, address/token/tx/block data, decoder registry).
2. UI for `/explorer` landing + detail pages; allowlist badges, fallback detection banners, CTA to wallet/swap.
3. Extend allowances reuse, SS58 support, periodic refresh logic.
4. Tests: parsing edge cases, log decoding, fallback scenarios e2e.

### M9 — Social & Reputation Module (Spec 3.8)
1. SDK social (profile, post, follow, like, tip, moderation, reputation) + IPFS integration & typed data helpers.
2. API routes for social mutations, notifications, reputation recalculations, optional tipnote contract attachments.
3. UI `/social`, profile & post detail, composer, feed, tips, moderation queue, notifications, badge display.
4. Reputation engine implementation (weights, decay, anti-sybil), SBT issuance hooks, Playwright flows (post, tip, report, badge).

### M10 — Hardening, Docs & Launch
1. Cross-module QA, performance profiling, accessibility audit AA, localisation polish (FR/EN, skeleton ES).
2. Production readiness: SLO monitoring setup, Sentry release automation, security review (allowlists, CSP, rate limits).
3. Publish developer docs (setup, SDK usage, API reference), user guides (wallet/swap/staking/bridge/store/stats/explorer/social).
4. Launch checklist: env secrets, Vercel preview/staging/prod alignment, rollback practice, post-launch monitoring plan.

## Operating Cadence
1. **Before starting a task**: confirm dependencies cleared in AGENTS.md checklist, sync with latest `main`, review open ADRs.
2. **During development**: maintain small PRs per feature slice; update status checkboxes in this file.
3. **Validation**: run `yarn lint`, `yarn typecheck`, `yarn test:unit`, `yarn test:e2e`, `yarn build`. Capture coverage reports.
4. **Documentation**: update feature README/ADR + changelog entry; attach screenshots or Loom for UI changes.
5. **Handover**: ensure preview deployment link in PR, note manual test steps + env vars touched.

## Backlog Hygiene & Tracking
- Use this file to track status: mark `[ ]` → `[x]` when milestone complete; add sub-bullets for in-flight tasks.
- Record blockers under each milestone and notify project owner.
- Maintain references to specifications sections for traceability (e.g., `Spec §3.1.5`).

## Status Checklist
- [x] M0 Foundations
- [x] M1 Design System & Core SDK
- [x] M2 Wallet
- [x] M3 Swap
  - [x] SDK routing + quotes + approvals (Spec §3.2.1)
  - [x] Web swap UI with settings, route insights, analytics hook (Spec §3.2.2)
- [ ] M4 Staking
- [ ] M5 Bridge
- [ ] M6 App Store
- [ ] M7 Analytics
- [ ] M8 Explorer
- [ ] M9 Social & Reputation
- [ ] M10 Hardening & Launch

## Reference Links
- Product Spec (source message)
- Theme guide: `src/app/theme.css`, Tailwind config once created.
- ADRs directory (to be created under `/docs/adrs`).

Keep this document updated as the single source of truth for RA1O delivery steps and expectations.
