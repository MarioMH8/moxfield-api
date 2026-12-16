---
'moxfield-api': minor
---

feat: read a card page and its price history

- `cards.details()` reads `GET /v2/cards/details/{id}`: the card plus every printing Moxfield knows for its `uniqueCardId`.
- `cards.prices()` reads `GET /v2/cards/{id}/prices`: one point per day, with the provider prices Moxfield had that day.
- `CardEditionType` and `CardPricePointType` are exported from both entrypoints and validated by `moxfield-api/strict` with `CardEditionSchema` and `CardPricePointSchema`.
