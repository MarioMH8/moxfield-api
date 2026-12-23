---
'moxfield-api': minor
---

feat(wishlist): clear preferred printings and import them from the collection

`wishlist.clearPreferredPrintings()` deletes every preferred printing and `wishlist.importFromCollection({ clearExisting })` derives them from the account's collection through `/preferred-printings/import-from-collection`. Both need a session, have input contracts, default MSW handlers, tests and documentation.
