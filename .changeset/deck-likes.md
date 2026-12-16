---
'moxfield-api': minor
---

feat: like and unlike decks

- `MoxfieldApi#decks.like(publicId)` / `unlike(publicId)` — likes or unlikes a public deck (`POST /v1/decks/all/{publicId}/like` and `/unlike`) and returns `{ likeCount }`.
- New exported type: `LikeCountType`.
