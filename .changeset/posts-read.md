---
'moxfield-api': minor
---

feat(posts): read posts and replies

- `posts.get(id)` reads one public post from `social-api.moxfield.com`.
- `posts.replies(id, options)` reads one page of a post's replies with `limit`, `action` and `timestamp` cursors.
- Both validate the post id and resolve with the typed `SocialPost`/`FeedPage` shapes.
