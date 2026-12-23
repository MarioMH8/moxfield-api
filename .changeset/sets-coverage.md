---
'moxfield-api': patch
---

test(sets): cover the set surface on strict

`sets.coverage.test.ts` runs `sets.list()`, `sets.upcoming()` and `sets.get()` on `moxfield-api/strict` against their recorded fixtures, rejects a blank code before sending and checks the set schemas against missing, unknown and invalid fields. `docs/agents/development.md` records the coverage and fixtures.
