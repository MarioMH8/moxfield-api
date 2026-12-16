---
'moxfield-api': patch
---

test: cover the co-author surface on the strict entrypoint

- `decks.authors.surface.test.ts` drives every co-author call through `StrictMoxfieldApi` and checks each route.
- `docs/agents/development.md` records the co-author coverage and which calls answer with a body.
