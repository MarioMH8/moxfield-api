---
'moxfield-api': patch
---

test(collection): cover the collection read surface on strict

`collection.coverage.test.ts` runs the collection, wish list and trade binder reads against their fixtures on `moxfield-api/strict`, rejects invalid input before sending, and keeps the authenticated reads behind `UnauthenticatedMoxfieldError`. `docs/agents/development.md` records the coverage and the synthetic fixtures.
