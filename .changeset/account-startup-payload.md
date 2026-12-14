---
'moxfield-api': patch
---

fix(account): align the startup context with the current payload

- `AccountRefreshType` drops `check_promos` (the API no longer sends it) and `refresh.preferences` accepts `isFirstMoxleComplete`.
- `AccountContextType` gains `commanderBrackets` (`CommanderBracketsType`) and `muted` (`AccountMutedUserType[]`, with `mutedAtUtc` rebuilt as a `Date`).
- `wishList` gains `viewerInfo` (the same shape as `DeckViewerType`); the wish-list deck moves to `AccountWishListDeckType`, which accepts the omitted colour percentage maps and models the new `tags` map.
- The startup fixture's `expiration` is now 2099 so the session unit tests no longer depend on the wall clock.
