---
'moxfield-api': patch
---

test: cover deck deletion on the strict entrypoint

- `decks.delete.surface.test.ts` drives `decks.delete()` through `StrictMoxfieldApi` and checks the empty contract and the blank-id guardrails.
- `docs/agents/development.md` records that the call answers without a body and that restore is moderator-only.
