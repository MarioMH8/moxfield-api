---
'moxfield-api': minor
---

feat(mcp): add the `moxfield-api-mcp` stdio server binary

- New optional peer dependencies: `@modelcontextprotocol/server` and `node-tls-client`. The library entrypoints keep zero runtime dependencies.
- The new `moxfield-api-mcp` binary starts an MCP server over stdio with the package name and version. Tools and transport are wired in follow-up changes.
