---
'moxfield-api': minor
---

feat: add, update and remove cards of a deck board

- `MoxfieldApi#decks.addCard(deck, board, options)` — adds copies of one card to a board (`POST /v2/decks/{id}/cards/{board}`). The answer is the new board card under `card`, the recalculated `autoBracket` and the passive maps the deck editor keeps next to it.
- `MoxfieldApi#decks.updateCard(deck, board, cardId, options)` — rewrites the fields of one board card (`PUT /v2/decks/{id}/cards/{board}/{cardId}`): quantity, finish, the foil/alter/proxy flags and the CMC, mana cost and colour overrides. Only the fields passed travel in the payload and a `null` override clears it.
- `MoxfieldApi#decks.removeCard(deck, board, cardId)` — removes one card from a board (`DELETE /v2/decks/{id}/cards/{board}/{cardId}`) and reports the recalculated `autoBracket`.
- Every card mutation takes a deck handle (`id`, `publicId`, `version`, the three values `deckList.findById()` returns) and sends Moxfield's optimistic-concurrency headers `X-Public-Deck-ID` and `X-Deck-Version`.
- New exported types: `DeckReference`, `DeckCardAddOptions`, `DeckCardUpdateOptions`, `DeckCardMutationType` and `DeckCardRemovalType`.
