---
'moxfield-api': minor
---

feat: save deck boards in bulk

- `MoxfieldApi#decks.saveBoards(deck, options)` — replaces every board of the deck with decklist text (`PUT /v3/decks/{publicId}/bulk-edit`) using the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. The answer is `{ isSuccessful, deck }`.
- New exported types: `DeckBulkEditResultType`, `DeckSaveBoardsOptions`.
