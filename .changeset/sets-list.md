---
'moxfield-api': minor
---

feat(sets): list every set

`sets.list()` reads `GET /sets` and returns every set Moxfield knows with its code (`abbreviation`), name, type, card count, flags and release date. The set shape has its output schema (validated by `moxfield-api/strict`), a recorded fixture and a default MSW handler.
