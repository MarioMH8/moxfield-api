---
'moxfield-api': minor
---

feat(mcp): harden deck id handling and enrich bulk edit output

- Deck id fields now state whether they expect the internal `id` or the `publicId`, and `list_my_decks` explains both identifiers.
- `delete_deck` resolves the deck in the signed-in library first, rejects `publicId` values and public URLs with an actionable error, supports `dryRun: true` to preview the target, and returns the deleted deck's name.
- `get_deck_bulk_edit` also returns `commanders` and `partners` decklist lines read from the full deck while keeping `boards` unchanged for `save_deck_boards`.
- `set_deck_primer` and `save_deck_boards` descriptions clarify their inputs.
