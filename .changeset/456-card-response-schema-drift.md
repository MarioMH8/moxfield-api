---
'moxfield-api': patch
---

fix(schemas): accept live foil price history fields and ambiguous-name error type

`CardPricePointSchema` now accepts the foil/etched provider fields Moxfield returns in card price history, and `CardQueryErrorSchema` accepts the optional `type` field returned with ambiguous card-name errors. Generated types and parity stay aligned.
