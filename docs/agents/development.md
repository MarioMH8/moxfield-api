# Development and testing

Use the smallest command that validates the changed behavior.

## Commands

| Task                    | Command                                            |
|-------------------------|----------------------------------------------------|
| Install dependencies    | `bun install`                                      |
| Run unit tests          | `bun run test`                                     |
| Run integration tests   | `bun run test:integration`                         |
| Run the complete suite  | `bun run test:all`                                 |
| Test the API surface    | `bun test ./test/moxfield-api.integration.ts`             |
| Test the fetcher        | `bun test ./src/fetcher`                           |
| Lint                    | `bun run lint`                                     |
| Fix lint issues         | `bun run lint:fix`                                 |
| Build                   | `bun run build`                                    |

## Test layout

- Unit tests live next to the source in `src/` and run in CI with `bun run test`.
- `bunfig.toml` preloads `test/setup.ts`, which enables the MSW network before any test file is evaluated. That means the API modules capture the intercepted `fetch` at import time, so test files use plain static imports and only call `network.use()` for error or edge responses.
- `test/fixtures/` holds every recorded payload plus `defaultHandlers`: one happy-path handler per endpoint that answers from the fixture and appends the incoming `Request` to the shared `requests` log. A test that only asserts what the library sends needs no handler of its own.
- API-facing tests live in `test/` and exercise the public entry against the real Moxfield API. They are opt-in because the API can be blocked by Cloudflare from CI runners; run them with `bun run test:integration`, which sets `MOXFIELD_INTEGRATION=1` so the preload skips MSW. `bun run test:all` runs the unit suite and then the integration suite.

`test:integration` cannot be trusted from CI or datacenter IPs: Cloudflare answers those requests with an HTML `403` regardless of User-Agent (TLS fingerprint), and the old failure mode was a misleading `SyntaxError` from `response.json()`. A typed `MoxfieldError` with status `403` from such an environment means the network is blocked, not that the API contract changed.

## Before committing

Run `bun run lint:fix`. Pre-push hooks run `bun run test`, `bun run lint:fix`, and `bun run typecheck`.
