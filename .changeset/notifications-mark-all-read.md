---
'moxfield-api': minor
---

feat(notifications): mark all notifications as read

- `notifications.markAllRead()` calls `POST /notifications/mark-as-read/all` on `api2.moxfield.com` and resolves with nothing.
- Requires `auth` and throws `UnauthenticatedMoxfieldError` before sending without a session.
