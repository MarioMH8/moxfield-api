---
'moxfield-api': minor
---

feat(account): upload and delete profile images and banners

- `account.setProfileImage(file)` / `deleteProfileImage()` manage the avatar (`/v1/users/profile/image`).
- `account.setBanner(file)` / `deleteBanner()` manage the profile banner (`/v1/users/profile/background-image`).
- Uploads send multipart form data preserving the boundary; all four need `auth`.
