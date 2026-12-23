---
'moxfield-api': patch
---

test(collection): cover the collection write surface on strict

`collection.write.coverage.test.ts` runs the collection add, update, remove, clear and bulk operations against the fixture on `moxfield-api/strict`, rejects invalid input before sending and keeps the authenticated calls behind `UnauthenticatedMoxfieldError`. `docs/agents/development.md` records the coverage and the synthetic mutation fixture.
