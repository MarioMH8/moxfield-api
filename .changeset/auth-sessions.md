---
'moxfield-api': minor
---

Add an optional `auth` session to `new MoxfieldApi({ auth })`. Every request then sends `Authorization: Bearer <access_token>` and `X-Session-User: <user_id>`, and with a `refreshToken` the library renews the session on the next request or after a `401`, retries once, and reports the rotated refresh token through `onRefresh`. A `401` without a usable session now throws `UnauthenticatedMoxfieldError`.
