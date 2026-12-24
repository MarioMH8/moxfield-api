---
'moxfield-api': minor
---

feat(mcp): expose profile write tools

- Added `update_profile`, `set_profile_image`, `delete_profile_image`, `set_profile_banner`, `delete_profile_banner`, `set_date_of_birth`, `set_collection_visibility`, `set_content_preferences`, `set_view_settings` and `set_user_preferences`.
- Image tools decode base64 uploads with the shared helper, and every tool requires the auth file and validates its input.
