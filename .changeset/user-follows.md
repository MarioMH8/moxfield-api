---
'moxfield-api': minor
---

feat(users): read the follow map of the signed-in account

- `users.follows()` calls `GET /v1/users/follows` and returns `UserFollowsMapType` (`following` and `followers` maps).
- Needs `auth` and throws `UnauthenticatedMoxfieldError` before sending a request without a session.
