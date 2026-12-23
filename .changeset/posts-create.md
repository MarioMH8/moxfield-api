---
'moxfield-api': minor
---

feat(posts): create posts

- `posts.create(options)` sends a multipart post to `POST /posts` on `social-api.moxfield.com` with `text`, `mentions`, `attachmentKeys`, `parentPostId`, `context` and `contextId`.
- Requires `auth`, rejects blank text before sending and validates the returned `SocialPost`.
