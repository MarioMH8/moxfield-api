---
'moxfield-api': minor
---

feat: delete and restore decks

- `MoxfieldApi#decks.delete(internalId)` — deletes one deck (`DELETE /v1/decks/{id}`); rejects blank ids and needs `auth`.
- `MoxfieldApi#decks.restore(internalId)` — restores one deleted deck (`DELETE /decks/deleted/{id}`); rejects blank ids and needs `auth`.
