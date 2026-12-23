---
'moxfield-api': minor
---

feat(collection): add, update and remove collection items

`collection.add()` posts one card to `POST /v1/collections` with the collection editor fields and the optional `setPrefPrinting` query flag, `collection.update(id, options)` edits one item with `PUT /v1/collections/{id}`, and `collection.remove(id)` deletes it. Each endpoint has its input contract, fixture, default MSW handler, tests and documentation. The authenticated calls fail with `UnauthenticatedMoxfieldError` without a session, and `update()` rejects an empty options object.
