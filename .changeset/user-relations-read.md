---
'moxfield-api': minor
---

feat(users): read user relations and dashboard

- `users.follows()`, `blocked()` and `muted()` read the account's relation lists.
- `users.followers(userName, options)`, `following(userName, options)` and `dashboard(options)` read public relation pages and the dashboard feed.
- Adds MCP tools for the new reads.
