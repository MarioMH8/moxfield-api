---
'moxfield-api': minor
---

feat: change the printing and finish of a deck card

- `MoxfieldApi#decks.setFinish(deck, cardId, finish)` — changes the finish of one board card (`POST /v2/decks/{id}/cards/{cardId}/finish`) and returns the updated card.
- `MoxfieldApi#decks.setEdition(deck, cardId, options)` — switches a board card to another printing (`PUT /v2/decks/{id}/cards/{cardId}/edition`) with the finish and alter flag, and returns the updated card.
- `MoxfieldApi#decks.useCheapest(deck, options?)` — repoints every card of the deck to its cheapest printing (`POST /v3/decks/{id}/use-cheapest`), with the affiliate to price against.
- `MoxfieldApi#decks.useCheapestCard(deck, cardId, options?)` — repoints one card (`POST /v2/decks/{id}/cards/{cardId}/use-cheapest`) and returns the printing it now carries.
- `MoxfieldApi#decks.usePreferred(deck)` — repoints every card to the viewer's preferred printing (`POST /v3/decks/{id}/use-preferred`).
- New exported type: `DeckCardEditionOptions` and `DeckCheapestOptions`.
