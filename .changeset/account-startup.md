---
'moxfield-api': minor
---

feat: start the authenticated account context

- `MoxfieldApi#account.startup()` — bootstraps the whole account context in one request (`POST /v1/startup/authenticated`) from the refresh cookie: session credentials, profile, preferences, follows, wish list and the Commander card lists. Needs `auth` with a `refreshToken`; without one it throws `UnauthenticatedMoxfieldError` before making any request.
- The session adopts the fresh bearer token and the rotated refresh cookie the answer carries, so every later request uses the new token and `onRefresh` receives the value to persist.
- New exported type: `AccountContextType`. `refresh.preferences` and `refresh.view_settings` are typed as records because Moxfield owns their keys.
- Both entrypoints expose the method and types; `moxfield-api/strict` validates the answer against the new `AccountContextSchema`.
