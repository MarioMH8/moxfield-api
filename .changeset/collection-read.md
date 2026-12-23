---
'moxfield-api': minor
---

feat(collection): read the collection and public collections

`collection.search()` and `collection.searchPublic()` expose `GET /v1/collections/search` and its public twin with the page's filters, pagination and totals. Each endpoint has its output schema, its input options schema (validated by `moxfield-api/strict`), a fixture and a default MSW handler; the collection item passes `deck` and `tradeBinder` through untyped because Moxfield sends its own summary object there.
