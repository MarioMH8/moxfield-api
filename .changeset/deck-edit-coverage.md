---
'moxfield-api': patch
---

test: cover the deck editing surface on the strict entrypoint

- `decks.edit.surface.test.ts` drives `decks.update()`, `setVisibility()`, `saveBoards()` and the four view-settings calls through `StrictMoxfieldApi` against their fixtures.
- `docs/agents/development.md` records that the view-settings calls answer without a body and that the bulk-edit result is a derived fixture.
