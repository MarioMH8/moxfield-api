---
'moxfield-api': minor
---

feat: override a card's colours, mana and type, and read EDHREC suggestions

- `MoxfieldApi#decks.edhrec(publicDeckId, options?)` — reads the EDHREC recommendations of a Commander deck (`POST /v2/decks/{publicId}/edhrec`, or `/edhrec/for-user` with `forUser`). It works for any public deck, so it needs no session, and the answer is the suggestion list sorted by score.
- `MoxfieldApi#decks.includeColor()` / `excludeColor(deck, uniqueCardId)` — counts a board card towards the deck's colour identity or leaves it out.
- `MoxfieldApi#decks.setCmcOverride()` / `unsetCmcOverride()`, `setManaCostOverride()` / `unsetManaCostOverride()` and `setPrimaryTypeOverride()` / `unsetPrimaryTypeOverride()` — turn the mana value, mana cost and primary type overrides of one card on and off.
- `MoxfieldApi#decks.setColorIdentityOverride(deck, cardId, colors)` / `unsetColorIdentityOverride()` — rewrite or clear the colour identity override of one card.
- New exported types: `DeckEdhrecOptions` and `DeckEdhrecType`.
