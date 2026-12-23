---
'moxfield-api': minor
---

feat(wishlist): read the wish list and the preferred printings

`wishlist.get()` exposes `GET /v3/wishlist` (the wish list deck plus the viewer's state), `wishlist.preferredPrintings()` lists `GET /preferred-printings` with pagination and a name filter, and `wishlist.preferredPrinting(uniqueCardId)` reads `GET /preferred-printings/{uniqueCardId}` as a card edition. Each endpoint gets its schema, a fixture, a default MSW handler and tests; the wish list fixture is the recorded `wishList` of the account context.
