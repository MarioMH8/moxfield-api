---
'moxfield-api': patch
---

test: cover the deck card surface on the strict entrypoint

- `decks.cards.test.ts` runs every card method (`addCard()`, `updateCard()`, `removeCard()`, `moveCard()`, `setCommanders()`, `setCompanion()`/`unsetCompanion()`, the finish, edition and printing methods, the eight override toggles, the colour calls and `edhrec()`) against the fixtures on `moxfield-api/strict`, so a fixture that stops matching its schema fails before a live mutation would touch an account.
- `docs/agents/development.md` records which card fixtures are recorded and which are derived, and why the mutations stay out of the opt-in integration suite.
