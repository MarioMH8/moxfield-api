---
'moxfield-api': minor
---

feat(mcp): expose notification write tools

- Added `mark_all_notifications_read` and `set_notification_preferences`.
- `set_notification_preferences` reuses the shared notification preference zod schema and rejects malformed preferences before calling Moxfield.
