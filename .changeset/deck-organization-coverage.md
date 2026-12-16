---
'moxfield-api': patch
---

test: cover the deck organization surface on the strict entrypoint

- `decks.organize.surface.test.ts` drives the folder, pin and bookmark mutations through `StrictMoxfieldApi` and checks each route.
- `docs/agents/development.md` records the organization coverage and which calls answer with a body.
