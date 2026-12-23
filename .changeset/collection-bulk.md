---
'moxfield-api': minor
---

feat(collection): clear and bulk collection operations

`collection.clear()` deletes the whole signed-in collection, `collection.bulkRemove()` removes many collection items, `collection.bulkMoveToTradeBinder()` moves them into a trade binder and `collection.bulkRemoveFromTradeBinder()` takes them out of one. Each endpoint has its input contract, default MSW handler, tests and documentation; empty id lists and blank ids are rejected before any request.
