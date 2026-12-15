---
'moxfield-api': minor
---

feat: move cards and fix the commanders of a deck

- `MoxfieldApi#decks.moveCard(deck, source, cardId, target, options)` — moves copies of one card between boards (`POST /v4/decks/{id}/{board}/cards/{cardId}/move-to/{targetBoard}`), with the quantity in the query string and the printing data the caller wants to keep per board. The answer carries the card on both boards and the recalculated bracket.
- `MoxfieldApi#decks.setCommanders(deck, options)` — replaces the commander board (`PUT /v4/decks/{id}/commanders`) with the commander, its partner and the oathbreaker signature spells, and returns the deck in full.
- `MoxfieldApi#decks.setCompanion(deck, cardId)` — fixes the companion (`PUT /v2/decks/{id}/cards/companions`) and returns it as a board card; `unsetCompanion(deck)` clears it (`DELETE`) without a payload.
- Every method sends `X-Public-Deck-ID` and `X-Deck-Version` and throws `UnauthenticatedMoxfieldError` without a session.
- New exported types: `DeckCardMoveOptions`, `DeckCommandersOptions`, `DeckCardMoveType` and `DeckCommandersType`.
