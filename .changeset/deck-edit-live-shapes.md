---
'moxfield-api': patch
---

Align the deck editing answers with the live API: `decks.update()` returns `DeckUpdateResultType` (`exportId`, `bracket`, `autoBracket`, `ignoreBrackets`, `mediaLinks`), `decks.setVisibility()` returns no body, `decks.saveBoards()` also returns `boardSummary`, per-board `errors` and `bulkEdit`, and `decks.setBracket()` includes `userBracket`.
