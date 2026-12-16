---
'moxfield-api': minor
---

feat(mcp): expose authenticated deck lifecycle and configuration tools

- Deck lifecycle tools: `create_deck`, `clone_deck`, `import_deck_text`, `import_deck_file` (JSON-friendly base64 + filename input), `delete_deck`, `update_deck`, `set_deck_visibility`, `save_deck_boards`.
- Deck configuration tools: `set_deck_primer`, `set_deck_bracket`, `set_card_tags`, `set_deck_view_settings`, `reset_deck_view_settings`, `set_my_deck_view_settings`, `reset_my_deck_view_settings`.
- Mutations returning a deck project it to a compact summary (use `get_deck` with `detail: "full"` for the raw deck); `delete_deck` carries a destructive hint.
