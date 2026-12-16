---
'moxfield-api': patch
---

Send a filename with `decks.importFile()`: Moxfield rejects a multipart part with an empty filename, so a bare `Blob` now uses `deck.txt` and a `File` keeps its name.
