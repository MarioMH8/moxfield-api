---
'moxfield-api': minor
---

feat(mcp): expose user relation read tools

- Added `list_following_users`, `list_blocked_users`, `list_muted_users`, `list_user_followers`, `list_user_following` and `get_user_dashboard`.
- Relation lists validate their pagination inputs and authenticated tools require the auth file.
