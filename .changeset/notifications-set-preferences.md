---
'moxfield-api': minor
---

feat(notifications): write notification delivery preferences

- `notifications.setPreferences(preferences)` validates the `NotificationPreferenceType[]` payload (on `/strict`) and sends `PUT /v1/notifications/preferences`.
- Requires `auth` and resolves with nothing.
