---
'moxfield-api': minor
---

feat: resolve cards by id, by set and from a scan

- `cards.byId()` and `cards.bySet()` answer one card through `GET /v1/cards/{id}` and `GET /v1/cards/{setCode}/{collectorNumber}`, unwrapped from the `card` field.
- `cards.cheapestPrintings()` answers the cheapest printing per provider for a list of `uniqueCardId`s through `GET /v1/cards/cheapest-printings`, sent as one comma-separated request.
- `cards.scan()` resolves the name a card scanner read through `GET /v1/card-scanning/lookup` and returns the card with the kind of match (`exact`, `set` or `fallback`); a `collectorNumber` requires a `set`.
- `CardScanType` and `CardScanOptions` are exported from both entrypoints; `moxfield-api/strict` validates the scan answer with `CardScanSchema`.
