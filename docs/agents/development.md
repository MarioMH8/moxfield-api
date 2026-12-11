# Development and testing

Use the smallest command that validates the changed behavior.

## Commands

| Task                    | Command                                            |
|-------------------------|----------------------------------------------------|
| Install dependencies    | `bun install`                                      |
| Run unit tests          | `bun run test`                                     |
| Run integration tests   | `bun run test:integration`                         |
| Run the complete suite  | `bun run test:all`                                 |
| Test the API surface    | `bun test ./test/moxfield-api.test.ts`             |
| Test the fetcher        | `bun test ./src/fetcher`                           |
| Lint                    | `bun run lint`                                     |
| Fix lint issues         | `bun run lint:fix`                                 |
| Regenerate schema types | `bun run types:generate`                           |
| Check generated types   | `bun run types:check`                              |
| Build                   | `bun run build`                                    |

## Generated types

`src/schema/*/*.types.ts`, `src/schema/types.ts`, `src/schema/date-keys.ts` and
`src/schema/parity.ts` are generated from the zod schemas. Never edit them by
hand: change the schema, run `bun run types:generate`, and commit the result.
CI runs `types:check`, which regenerates in place and fails on any difference.

## Test layout

- Unit tests live next to the source in `src/` and run in CI with `bun run test`.
- API-facing tests live in `test/` and exercise the public entry against the real Moxfield API. They are opt-in because the API can be blocked by Cloudflare from CI runners; run them with `bun run test:integration`.

`test:integration` cannot be trusted from CI or datacenter IPs: Cloudflare answers those requests with an HTML `403` regardless of User-Agent (TLS fingerprint), and the old failure mode was a misleading `SyntaxError` from `response.json()`. A typed `MoxfieldError` with status `403` from such an environment means the network is blocked, not that the API contract changed.

## Before committing

Run `bun run lint:fix`. Pre-push hooks run `bun run test`, `bun run lint:fix`, and `bun run typecheck`.
