---
'moxfield-api': minor
---

feat(sets): list upcoming sets

`sets.upcoming()` reads `GET /sets/upcoming` and returns the announced sets with the same `SetType` shape `sets.list()` uses. The endpoint shares the set output schema and has its own recorded fixture, default MSW handler and strict validation test.
