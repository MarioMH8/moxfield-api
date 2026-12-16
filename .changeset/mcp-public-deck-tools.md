---
'moxfield-api': minor
---

feat(mcp): expose public deck, search and hub tools

- Tools: `get_deck`, `export_deck`, `get_deck_comments`, `get_comment_replies`, `get_deck_history`, `filter_deck_cards`, `get_deck_primer`, `search_decks`, `search_decks_top` and `list_hubs`.
- Deck, comment, history and hub results are compact projections by default, with `detail: "full"` and top-level `fields` available on detail/list tools.
- Deck exports are returned as verbatim text; Moxfield errors become MCP tool errors.
