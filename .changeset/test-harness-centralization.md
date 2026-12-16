---
'moxfield-api': patch
---

refactor: centralise the test harness and harden the covered edge cases

- The test utilities now live under `test/` only (fixtures, the single MSW handler
  registry, the preload and shared helpers/API factories) and are imported through
  the `@test/*` path alias. Contract tests call the public `MoxfieldApi` and
  `StrictMoxfieldApi` entrypoints instead of constructing internal API classes.
- The duplicated strict "surface" tests with hand-written fetchers were folded into
  the contract tests and `src/schema/fixtures.test.ts`.
- Live tests moved to `e2e/` (`public.e2e.ts` and `authenticated.e2e.ts`), with
  `test:e2e`, `test:e2e:public` and `test:e2e:authenticated` scripts.
- Added the missing `cardsNamed` contract tests and fixture, strict export coverage,
  reader tests and `RetryFetcher` edge cases. The JSON reader now preserves existing
  `Date` values during `parse`, and `RetryFetcher` honours an explicit `Retry-After`
  of `0`, falls back to the configured backoff for a missing/malformed header, and
  no longer waits after the final attempt.
