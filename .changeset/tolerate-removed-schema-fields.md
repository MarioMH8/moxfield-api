---
'moxfield-api': patch
---

fix(schema): tolerate removed `prices.lastUpdatedAtUtc` and `deckSearch` `matchedCards`/`matchTypes`; `PricesType.lastUpdatedAtUtc` widens from `Date` to `Date | null | undefined`
