---
'moxfield-api': patch
---

Align the create and import answers with the live API: `decks.create()` omits `deck` when no text was imported, and `importText()` / `importFile()` also return `boardSummary`, `errors`, `publicId` and `totalImportedCount`.
