---
'moxfield-api': patch
---

fix(trade-binders): validate options passed to get()

`tradeBinders.get()` now rejects a non-object options value with a `TypeError` before building the query, next to the existing blank-id and strict-schema validation. The get endpoint itself was already delivered in #234; this leaf closes its validation gap with tests.
