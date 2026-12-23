---
'moxfield-api': minor
---

feat(mcp): expose collection import and download tools

- Tools: `import_deck_to_collection`, `import_profile_to_collection`, `import_file_to_collection` (base64 `contentBase64` + `filename`) and `download_collection`.
- The tools reuse the shared collection import schemas, require the configured MCP session, and decode base64 uploads through a shared helper also used by the deck import tool.
