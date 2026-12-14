---
'moxfield-api': minor
---

feat: search the personal deck library

- `MoxfieldApi#decks.searchLiked()` / `searchFollowed()` / `searchPersonal()` / `searchBookmarked()` — the four personal library searches (`GET /v2/decks/liked/search`, `/followed/search`, `/personal/search` and `GET /v1/decks/bookmarked/search`).
- `searchLiked()`, `searchFollowed()` and `searchBookmarked()` return a normal `DeckSearchType` page, so the items and the pagination metadata are the same `deckSearch.search()` returns; `pageNumber` and `pageSize` are validated like everywhere else.
- `searchPersonal()` returns a `PersonalDeckSearchType` page: the same deck search item plus the `folder` the deck lives in.
- New exported types: `PersonalDeckType` and `PersonalDeckSearchType`.
- Every search needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`.
- The options are typed as `LibrarySearchOptions`.
