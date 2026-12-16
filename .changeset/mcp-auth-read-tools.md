---
'moxfield-api': minor
---

feat(mcp): expose authenticated account and library read tools

- Account tools: `get_account_context`, `logout_account`, `logout_account_everywhere`. Account context summaries omit access/refresh tokens even in full detail mode.
- Library read tools: `get_deck_bookmarks`, `get_deck_viewer`, `get_deck_bulk_edit`, `search_liked_decks`, `search_followed_decks`, `search_personal_decks`, `search_bookmarked_decks`, `list_folders`, `list_my_decks`.
- Authenticated tools fail with an actionable error when the MCP server started without an auth file, while public tools continue to work.
