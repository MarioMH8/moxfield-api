---
'moxfield-api': minor
---

feat(mcp): expose preferred printing write tools

- Tools: `set_preferred_printing`, `remove_preferred_printing`, `clear_preferred_printings` and `import_preferred_printings_from_collection`.
- The tools reuse the shared preferred printing input schemas, require the configured MCP session and mark the remove/clear calls with `destructiveHint`.
