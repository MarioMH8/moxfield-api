---
'moxfield-api': minor
---

feat(users): read follower pages and the dashboard feed

- `users.followers(userName, options)` and `users.following(userName, options)` read public follower/following pages with pagination and no session.
- `users.dashboard(options)` reads `GET /v2/dashboards/user` with `followingPageSize` and `allPageSize`, returning the typed `UserDashboardType`.
