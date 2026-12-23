---
'moxfield-api': minor
---

feat(mcp): expose collection write and bulk tools

- Collection write tools: `add_collection_card`, `update_collection_card`, `remove_collection_card`.
- Collection bulk tools: `clear_collection`, `bulk_remove_collection`, `bulk_move_collection_to_trade_binder`, `bulk_remove_collection_from_trade_binder`.
- The tools reuse the shared collection input schemas, keep mutations behind the configured MCP session and mark destructive calls with `destructiveHint`.
