---
'moxfield-api': minor
---

feat(mcp): use `node-tls-client` as the optional MCP transport

- The `moxfield-api-mcp` binary imports `node-tls-client` dynamically, creates a Chrome-fingerprinted TLS session and passes the resulting `fetch`-shaped transport to `MoxfieldApi`.
- If the optional peer is missing, the binary fails with the exact install or `npx` command instead of falling back to the Node `fetch` that Cloudflare rejects.
- The transport supports GET/POST/PUT/PATCH/DELETE and string, form, multipart, Blob and binary bodies, and closes the native session on shutdown.
