---
'moxfield-api': minor
---

feat(trade-binders): read the trade binders

`tradeBinders.list()` exposes `GET /v1/trade-binders` and `tradeBinders.get(publicId, options)` searches one binder through `GET /v1/trade-binders/{publicId}/search` with the collection filters, returning the binder plus its cards as collection items. Both endpoints get their schemas, fixtures, default MSW handlers and tests.
