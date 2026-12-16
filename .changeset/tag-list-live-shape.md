---
'moxfield-api': patch
---

Align the card tag and comment payloads with the live API: `tags.list()` accepts the full deck summary and `deckId` of a deck tag, `tags.rename()` returns `CardTagRenameResultType`, and comment authors may omit `displayName`.
