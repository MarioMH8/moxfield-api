---
'moxfield-api': patch
---

test(account): cover profile preferences and the account context on strict

- Added strict coverage for the notification preferences fixture and the typed `AccountContextType` preference sections (`preferences`, `view_settings`, `collectionVisibility`, `mature_content_pref`).
- Documented that `GET /v1/users/details/{userName}` is moderator-only, so `account.details()` stays out of the public surface.
