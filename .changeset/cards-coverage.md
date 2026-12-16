---
'moxfield-api': patch
---

test: cover and document the card surface

- `cards.coverage.test.ts` runs every card method (`search()`, `lookup()`, `named()`, `details()`, `prices()`, `editions()`, `rulings()`, `byId()`, `bySet()`, `cheapestPrintings()` and `scan()`) against its recorded fixture on `moxfield-api/strict`, asserts that no method reaches the network with a blank required value, and that a card fixture with an unknown field fails the schema.
- The `Cards` section of `DOCUMENTATION.md` is alphabetical like the rest of the reference, and `docs/agents/development.md` records that the card fixtures are recorded from the live API because the surface is read-only.
