---
'moxfield-api': minor
---

feat(social): read notifications and feeds

- `notifications.list(options)` and `notifications.unreadCount()` on social-api.
- `feed.timeline(options)` and `feed.deck(publicId, options)`.
- `comments.mostRecent()` is not exposed: `GET /v1/comments/most-recent` is moderator-only.
- Adds MCP tools for notifications and feeds.
