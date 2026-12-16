# Conventions

## Runtime and package management

Use Bun for package management, scripts, and tests. Do not add Node-specific scripts.

## Imports

Inside `src/`, use relative imports. `mcp/` consumes the library and the shared
schemas through the `tsconfig.json` path alias `@lib/*` (mapped to `./src/*`):
for example `@lib/moxfield-api`, `@lib/schemas/input`, `@lib/schemas/output` or
`@lib/schemas`. Do not import `src/` with relative paths from `mcp/`.

`@test/*` maps to `./test/*` for test utilities. Both aliases resolve in Bun
tests, `tsdown`, `tsc --noEmit` and ESLint.

## Linting

ESLint uses `@hexadrop/eslint-config` through `eslint.config.js`. Run `bun run lint:fix` before committing.

## Versioning

Use Changesets. Every package behavior change needs `bun changeset add`.
