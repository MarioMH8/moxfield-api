---
'moxfield-api': minor
---

feat(users): read blocked and muted users

- `users.blocked()` and `users.muted()` call `GET /v1/users/blocked` and `GET /v1/users/muted`, returning entries with their timestamp rebuilt as a `Date` and the user summary.
- Both need `auth` and throw `UnauthenticatedMoxfieldError` before sending a request without a session.
