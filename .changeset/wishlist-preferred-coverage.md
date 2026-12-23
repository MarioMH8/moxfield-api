---
'moxfield-api': patch
---

test(wishlist): cover the preferred printing write surface on strict

`wishlist.write.coverage.test.ts` runs the preferred printing set, remove, clear and import methods on `moxfield-api/strict`, rejects invalid input before sending and keeps the authenticated calls behind `UnauthenticatedMoxfieldError`. `docs/agents/development.md` records the coverage and inferred empty mutation answers.
