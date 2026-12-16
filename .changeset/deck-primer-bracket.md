---
'moxfield-api': minor
---

feat: write the deck primer and set its Commander bracket

- `MoxfieldApi#decks.setPrimer(deck, content)` — writes the primer markdown of one deck (`PUT /v1/decks/{id}/primer`) with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. The content travels verbatim, including an empty string to clear it.
- `MoxfieldApi#decks.setBracket(deck, options)` — sets the Commander bracket (`userBracket`, 1–5) and/or `ignoreBrackets` through `PUT /v1/decks/{id}/bracket`, with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. At least one option is required.
- New exported types: `DeckBracketOptions` and `DeckBracketType`.
