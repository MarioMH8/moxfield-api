---
'moxfield-api': minor
---

feat(notifications): read notifications and the unread count

- `notifications.list(options)` calls `GET /notifications` on `api2.moxfield.com` with the shared cursor options and parses the grouped notification payload.
- `notifications.unreadCount()` calls `GET /notifications/unread-count` and returns `UnreadNotificationCountType`.
- Both require `auth` and throw `UnauthenticatedMoxfieldError` without a session.
