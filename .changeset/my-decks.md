---
'moxfield-api': minor
---

feat: add the authenticated deck library

- `MoxfieldApi#decks.list()` — fetches every deck of the signed-in account (`GET /v3/decks`), including private and unlisted decks, in one request. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`.
- Each deck carries its folder and pin state, and the response exposes `pinnedDeckIds`, which reference the internal `decks[].id` rather than `decks[].publicId`.
- New exported types: `DeckSummaryType` and `DeckOverviewType`, plus the matching `DeckSummarySchema` and `DeckOverviewSchema`.
