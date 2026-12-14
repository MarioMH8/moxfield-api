---
'moxfield-api': patch
---

refactor: split the account context into one schema per section

- `AccountContextType` is now composed of four named types, each with its own schema: `AccountRefreshType`, `AccountFollowsType`, `AccountWishListType` and `AccountListsType`. The startup answer and its types do not change.
- `refresh.preferences` and `refresh.view_settings` stop being untyped records: the schemas name the flags the deck builder reads, all optional, so a new flag still shows up as a validation failure instead of slipping through.
- The startup fixture carries every section of the context, with placeholder tokens (`sanitized-access-token`, `sanitized-refresh-token`) and no personal data.
