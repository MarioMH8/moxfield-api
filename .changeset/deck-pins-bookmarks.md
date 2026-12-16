---
'moxfield-api': minor
---

feat: pin, reorder and bookmark decks

- `MoxfieldApi#decks.pin(internalId)` / `unpin(internalId)` — pins or unpins a deck (`POST`/`DELETE /decks/pins/{id}`).
- `MoxfieldApi#decks.reorderPins(deckIds)` — rewrites the pinned order (`PUT /decks/pins/order`) with the explicit id list.
- `MoxfieldApi#decks.bookmark(internalId)` / `unbookmark(internalId)` — bookmarks or unbookmarks a deck (`POST`/`DELETE /v1/deck-bookmarks/{id}`).
- All reject blank ids and need `auth`.
