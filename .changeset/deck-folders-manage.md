---
'moxfield-api': minor
---

feat: manage deck folders and move decks in and out

- New `MoxfieldApi#deckFolders` class: `create(name)`, `update(folderId, name)`, `delete(folderId)`, `addDeck(folderId, deckId)` and `removeDeck(folderId, deckId)` over `/v1/deck-folders` and `/v1/deck-folders/{folderId}/decks/{deckId}`. Every call needs `auth`.
- Exposes `DeckFolderType` from the existing folder schema.
