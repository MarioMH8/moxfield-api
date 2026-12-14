---
'moxfield-api': minor
---

feat: close the authenticated session

- `MoxfieldApi#account.logout()` — closes the current session (`POST /v2/account/logout`). The refresh cookie it invalidates stops working.
- `MoxfieldApi#account.logoutEverywhere()` — revokes every session of the account, including other devices (`POST /v1/account/logout-everywhere`).
- Both need `auth` and throw `UnauthenticatedMoxfieldError` without a session, before sending anything; both resolve with nothing because Moxfield answers `204 No Content`.
- The reader gains `empty()`, so a request whose success carries no body is neither parsed as JSON nor validated as one.
