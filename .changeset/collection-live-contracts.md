---
'moxfield-api': major
---

fix(collection,wishlist,trade-binders): align contracts with the live API

**Breaking changes** to the collection, wishlist and trade binder surface: `collection.add()` requires `cardLanguageId`, `collection.update()` requires `cardId`, `cardLanguageId` and `quantity`, `collection.importDeck()` takes the deck `publicId`, and `wishlist.preferredPrinting()` returns the preferred-printing entry type instead of a card edition.

- `collection.add()` now requires `cardLanguageId`, and `collection.update()` requires `cardId`, `cardLanguageId` and `quantity`, matching the live API.
- `collection.importDeck(publicDeckId, options)` sends the deck `publicId` as `publicDeckId`; `collection.importFile()` maps its options to Moxfield's `default*` query names and exposes the import `format`; `collection.importProfile()` posts a JSON body with the mapped options and defaults `format` to `tappedOut` (the only profile source Moxfield supports).
- `collection.download()` requests a short-lived token from `/v1/account/token/download` and downloads the CSV with `access_token` in the query, instead of sending the session bearer to the legacy host.
- Collection search/public search, collection item, trade binder, trade binder search and preferred printing schemas and fixtures now follow the live payload shapes, accepting optional `hasMore`/`searchSessionId` and empty-page totals where Moxfield omits them.
- `wishlist.preferredPrinting()` returns `PreferredPrintingType` with `cardId`, `finish`, timestamps and the full card; the MCP `get_preferred_printing` projection keeps those fields.
- `CollectionImportTypeSchema` now validates the live `isSuccessful` flag and per-line error objects.
