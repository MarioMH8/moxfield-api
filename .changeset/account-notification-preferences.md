---
'moxfield-api': minor
---

feat(account): read notification preferences

- `account.notificationPreferences()` reads `GET /v1/notifications/preferences` and returns the notification channels of the signed-in account.
- Adds the `get_notification_preferences` MCP tool.
