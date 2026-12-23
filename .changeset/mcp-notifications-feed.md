---
'moxfield-api': minor
---

feat(mcp): expose notification and feed tools

- Added `list_notifications`, `get_unread_notification_count`, `get_timeline` and `get_deck_feed`.
- Authenticated tools fail with an actionable error without `MOXFIELD_AUTH_FILE`; the public deck feed works anonymously.
