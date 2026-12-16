---
'moxfield-api': minor
---

feat: resolve a single card by name

- `cards.lookup()` resolves one printing through `GET /v2/cards/lookup`, narrowed with an optional set code and collector number, and answers the card itself.
- `cards.named()` resolves a card from a partial name through `GET /v2/cards/named`, the fuzzy match behind the deck editor's card box, optionally restricted to one set.
- `CardLookupOptions` and `CardNamedOptions` are exported from both entrypoints; `moxfield-api/strict` validates both answers with `CardSchema`.
