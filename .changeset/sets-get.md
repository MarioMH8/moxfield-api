---
'moxfield-api': minor
---

feat(sets): get a set with its cards

`sets.get(code)` reads `GET /sets/{code}` and returns the set metadata plus its full cards. A blank code is rejected before sending and the value is encoded once; the strict entrypoint validates both the set and every card against the shared schemas.
