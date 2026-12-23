---
'moxfield-api': minor
---

feat(mcp): expose trade binder write tools

- Tools: `create_trade_binder`, `update_trade_binder`, `delete_trade_binder` and `search_trade_binder_cards` (the task-named alias of `get_trade_binder` for `tradeBinders.get`).
- The tools reuse the shared trade binder input schemas, require the configured MCP session, project the binder compactly and mark deletion with `destructiveHint`.
