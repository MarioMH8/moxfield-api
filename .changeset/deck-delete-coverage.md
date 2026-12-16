---
'moxfield-api': patch
---

test: cover deck deletion and restoration on the strict entrypoint

- `decks.delete.surface.test.ts` drives `decks.delete()` and `decks.restore()` through `StrictMoxfieldApi` and checks the empty contract and the blank-id guardrails.
- `docs/agents/development.md` records that both calls answer without a body.
