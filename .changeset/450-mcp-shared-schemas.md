---
'moxfield-api': patch
---

refactor(mcp): reuse library input schemas through the `@lib` alias

The MCP server now imports the library and its shared Zod schemas through the `@lib/*` tsconfig path alias and reuses the library input option schemas, enums, `DeckReference` and pagination definitions. Only MCP-specific argument wrappers and projections remain in `mcp/tools`.
