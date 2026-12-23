---
'moxfield-api': minor
---

feat(collection): import decks and public profiles

`collection.importDeck(deckId, options)` and `collection.importProfile(userName, options)` post to `/v1/collections/import-deck` and `/v1/collections/import-profile` with the shared condition, language, trade binder and pricing query options, returning the imported count and unresolved lines. Both need a session, have input contracts, a fixture, default MSW handlers, tests and documentation.
