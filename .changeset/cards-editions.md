---
'moxfield-api': minor
---

feat: list the printings and the rulings of a card

- `cards.editions()` lists every printing of a `uniqueCardId` through `GET /v3/cards/editions/{uniqueCardId}`.
- `cards.rulings()` lists the official rulings of a `uniqueCardId` through `GET /v3/cards/rulings/{uniqueCardId}`; a card without rulings answers an empty list.
- `CardRulingType` is exported from both entrypoints and validated by `moxfield-api/strict` with `CardRulingSchema`.
