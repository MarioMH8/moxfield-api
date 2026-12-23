---
'moxfield-api': minor
---

feat(mcp): expose collection, wishlist and trade binder read tools

- Collection tools: `search_collection`, `search_public_collection`.
- Wishlist tools: `get_wishlist`, `list_preferred_printings`, `get_preferred_printing`.
- Trade binder tools: `list_trade_binders`, `get_trade_binder`.
- Collection items, preferred printings and binder pages use compact projections by default with `detail: "full"` or `fields` opt-ins; authenticated tools require the configured MCP session.
