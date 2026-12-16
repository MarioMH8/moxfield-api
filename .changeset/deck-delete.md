---
'moxfield-api': minor
---

feat: delete decks

- `MoxfieldApi#decks.delete(internalId)` — deletes one deck (`DELETE /v1/decks/{id}`); rejects blank ids and needs `auth`.
