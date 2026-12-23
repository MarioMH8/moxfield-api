---
'moxfield-api': minor
---

feat(account): write birth date and account preferences

- `account.setDateOfBirth(dateOfBirth)`, `setCollectionVisibility(visibility)`, `setContentPreferences(matureContentPref)`, `setViewSettings(settings)` and `setUserPreferences(preferences)`.
- Payloads follow the web client (`{ dateOfBirth }`, `{ visibility }`, `{ matureContentPreference }`, settings map and preferences map); all need `auth` and validate on `/strict`.
