---
'moxfield-api': minor
---

feat(account): update the public profile

- `account.updateProfile(options)` sends `PUT /v1/users/profile` as JSON with `displayName`, `location`, `preferredPronouns` and `profile` when set.
- Options are validated on `/strict`, and the mutation requires `auth`.
