---
'moxfield-api': minor
---

feat(mcp): expose user relation write tools

- Added `follow_user`, `unfollow_user`, `block_user`, `unblock_user`, `mute_user` and `unmute_user`.
- Each tool requires the auth file, validates its non-empty identifier and returns `ok` on success.
