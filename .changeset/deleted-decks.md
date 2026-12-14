---
'moxfield-api': minor
---

feat: read the deleted decks of a user

- `MoxfieldApi#decks.deleted(username)` — reads the deleted decks of one user (`GET /decks/{userName}/deleted`). Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`, and an empty user name throws a `TypeError` before the request.
- Each entry is a deck summary with `visibility: 'deleted'` and the moment it left the library in `deletedAtUtc` (a `Date` in both entrypoints).
- New exported types: `DeletedDeckType` and `DeletedDecksType`.
