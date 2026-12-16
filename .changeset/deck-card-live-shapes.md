---
'moxfield-api': patch
---

Align the card mutation answers and payloads with the live API: `addCard()` accepts an array of card tags, `updateCard()` takes the live `quantity`, `finish` and `printingData` fields and returns `DeckCardUpdateResultType`, `setFinish()` returns `DeckCardFinishResultType`, `setEdition()` returns `DeckCardEditionResultType`, and `moveCard()` reads the new `destinationQuantity`, `newMainCardId`, `companionIsMissing` and `userBracket` fields.
