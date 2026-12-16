---
'moxfield-api': minor
---

feat: save and reset deck view settings

- `MoxfieldApi#decks.setViewSettings(deck, options)` / `resetViewSettings(deck)` — saves or clears the deck's default view settings (`PUT`/`DELETE /v2/decks/all/{id}/view-settings`) with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers.
- `MoxfieldApi#decks.setMyViewSettings(deck, options)` / `resetMyViewSettings(deck)` — saves or clears the signed-in viewer's view settings for a deck (`PUT`/`DELETE /v2/decks/{id}/view-settings`).
- New exported type: `DeckViewSettingsOptions`.
