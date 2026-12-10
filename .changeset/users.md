---
'moxfield-api': minor
---

feat(users): add user lookups

- `MoxfieldApi#users.findById(userName)` — fetches a public user profile (`GET /v1/users/{userName}`), including badge objects, follower/deck counts and visibility settings.
- `MoxfieldApi#users.search(filter, { pageNumber, pageSize })` — single-page user search (`GET /v2/users/search-sfw`) with pagination metadata. The filter is validated client-side (at least 3 characters) so Moxfield's `400` is never reached.
- `MoxfieldApi#users.top()` — fetches the newest, most viewed and most followed users plus the spotlight profile (`GET /v2/users/top`).
- New Zod schemas: `BadgeSchema`, `UserProfileSchema`, `UserSummarySchema`, `UserSearchSchema`, `UserTopSchema`.
