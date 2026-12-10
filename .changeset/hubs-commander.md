---
'moxfield-api': minor
---

feat: add hubs and commander card lists

- `MoxfieldApi#hubs.list({ pageNumber, pageSize, filter })` — lists the deck hubs (`GET /v1/hubs`) with pagination metadata. `filter` is a case-insensitive substring match on the hub name (`commander` finds `cEDH`, `Com` finds nine hubs); an empty filter lists everything. There is no single-hub read (`GET /v1/hubs/{id}` answers `405`), so listing is the only hub endpoint; use the name with `deckSearch.search({ hubName })`.
- `MoxfieldApi#commander.gameChangers()` / `extraTurns()` / `massLandDenial()` — fetch the Commander bracket card lists (`GET /v1/commander/…`). Moxfield answers with `{ cards: { [uniqueCardId]: Card } }`; each helper unwraps the record and returns a plain `CardType[]`.
- New Zod schemas: `HubItemSchema`, `HubSearchSchema`, `CommanderCardsSchema` (the existing `HubSchema`, a name/description subset, is unchanged and still used by deck lists).
