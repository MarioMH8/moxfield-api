---
'moxfield-api': minor
---

feat: update deck settings and visibility

- `MoxfieldApi#decks.update(deck, options)` — rewrites the deck settings (`PUT /v2/decks/{id}`): name, format, description, visibility, hubs and the remaining fields the settings form sends, with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers.
- `MoxfieldApi#decks.setVisibility(deck, visibility)` — changes who can see the deck (`PUT /v2/decks/{id}/visibility`).
- New exported type: `DeckUpdateOptions`.
