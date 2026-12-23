---
'moxfield-api': minor
---

feat(posts): react, repost, delete and read link metadata

- `posts.like(id)` / `unlike(id)` return `LikeCountType`; `posts.repost(id)` / `unrepost(id)` return `RepostCountType`.
- `posts.delete(id)` deletes a post and resolves with nothing.
- `posts.metadata(url)` reads link preview metadata as a typed `LinkMetadataType`.
- Post mutations require `auth`; metadata needs no session.
