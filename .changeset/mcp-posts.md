---
'moxfield-api': minor
---

feat(mcp): expose post tools

- Added `create_post`, `get_post`, `list_post_replies`, `like_post`, `unlike_post`, `repost_post`, `unrepost_post`, `delete_post` and `get_post_metadata`.
- The create and replies tools reuse the shared post/feed option schemas; mutations require the auth file.
