# Reef All-in-One (RA1O)

Monorepo for the Reef All-in-One dApp. The goal is to deliver a unified experience for wallet, swap, staking, bridge, explorer, analytics, app store, and social features on Reefchain.

## Toolchain

- Node.js 20 LTS
- Yarn 4.9.2 (node-modules linker)
- Turborepo for task orchestration

Install dependencies once you have Yarn 4.9.2 available:

```bash
yarn install
```

## Workspace Layout

```
apps/
  web/            # Next.js 14 application (App Router)
packages/
  config/         # Shared ESLint/Tailwind/TypeScript presets
  sdk/            # Shared data access layer (skeleton)
  types/          # Centralised TypeScript types (skeleton)
  ui/             # Design system & components (skeleton)
  testing/        # Test utilities (skeleton)
```

## Core Scripts

All scripts are executed through Turborepo from the repository root:

| Command            | Description                                  |
| ------------------ | -------------------------------------------- |
| `yarn dev`         | Run development servers (`@ra1o/web`)        |
| `yarn build`       | Build all packages/apps                      |
| `yarn lint`        | Lint affected workspaces                     |
| `yarn typecheck`   | Type-check workspaces                        |
| `yarn test:unit`   | Run unit test suites (placeholder)           |
| `yarn test:e2e`    | Run end-to-end tests (placeholder)           |

To work on the web application only:

```bash
yarn dev --filter=@ra1o/web
```

## Next Steps

- Populate the shared packages (`packages/*`) with real implementations.
- Hook lint/typecheck/test pipelines to CI once the suites are ready.
- Follow the delivery plan in `AGENTS.md` for upcoming milestones.
