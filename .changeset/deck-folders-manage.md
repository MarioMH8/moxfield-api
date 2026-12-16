---
'moxfield-api': minor
---

feat: manage deck folders and move decks in and out

- `MoxfieldApi#decks.createFolder(name)`, `updateFolder(folderId, name)`, `deleteFolder(folderId)`, `addDeckToFolder(folderId, deckId)` and `removeDeckFromFolder(folderId, deckId)` manage the folders of the library over `/v1/deck-folders` and `/v1/deck-folders/{folderId}/decks/{deckId}`. Every call needs `auth`.
