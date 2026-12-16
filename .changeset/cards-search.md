---
'moxfield-api': minor
---

feat: search cards with Scryfall syntax

- `cards.search()` runs a Scryfall-style query against `GET /v2/cards/search` and returns one page of cards with `data`, `hasMore` and `totalCards`. The endpoint pages with `page`, so the option is `pageNumber` and there is no page size to configure.
- `CardSearchType` and `CardSearchOptions` are exported from both entrypoints; `moxfield-api/strict` validates the page against `CardSearchSchema`.
