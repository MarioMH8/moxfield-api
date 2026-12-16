---
'moxfield-api': patch
---

test: cover the social deck surface on the strict entrypoint

- `decks.social.surface.test.ts` drives deck likes, comments, replies and comment reactions through `StrictMoxfieldApi` and checks each route.
- `docs/agents/development.md` records the social coverage and which calls answer with a body.
