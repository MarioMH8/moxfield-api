---
'moxfield-api': patch
---

test: cover the deck primer, bracket and tag surface on the strict entrypoint

- `decks.tags.surface.test.ts` drives `decks.setPrimer()`, `decks.setBracket()`, `decks.setCardTags()` and every `tags` method through `StrictMoxfieldApi` against their fixtures, so a drift in the derived shapes fails before a live mutation would touch an account.
- `docs/agents/development.md` records that the bracket answer and the card-tag pages are derived fixtures, and which calls answer without a body.
