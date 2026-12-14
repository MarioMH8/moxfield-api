---
'moxfield-api': minor
---

feat: search the personal deck library

- `MoxfieldApi#decks.searchLiked()` / `searchFollowed()` / `searchPersonal()` / `searchBookmarked()` — the four personal library searches (`GET /v2/decks/liked/search`, `/followed/search`, `/personal/search` and `GET /v1/decks/bookmarked/search`).
- Each returns a normal `DeckSearchType` page, so the items and the pagination metadata are the same `deckSearch.search()` returns; `pageNumber` and `pageSize` are validated like everywhere else.
- Every search needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`.
- The options are typed as `LibrarySearchOptions`.
