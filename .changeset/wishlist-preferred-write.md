---
'moxfield-api': minor
---

feat(wishlist): set and remove preferred printings

`wishlist.setPreferredPrinting(uniqueCardId, { cardId, finish })` puts the preferred printing through `/preferred-printings/{uniqueCardId}` and `wishlist.removePreferredPrinting(uniqueCardId)` deletes it. Both need a session, reject blank ids, have their input contracts, default MSW handlers, tests and documentation.
