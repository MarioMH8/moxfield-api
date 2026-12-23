---
'moxfield-api': minor
---

feat(users): follow and unfollow users

- `users.follow(username)` calls `POST /v1/users/follow/{userName}` and returns the followed `UserSummaryType`.
- `users.unfollow(username)` calls `POST /v1/users/unfollow/{userName}` and resolves with nothing.
- Both require `auth`, reject blank names before sending and map failures to typed errors.
