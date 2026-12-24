---
'moxfield-api': minor
---

feat(fetcher): support proxies and surface Cloudflare blocks explicitly

- MCP accepts `--proxy <url>` / `MOXFIELD_PROXY_URL` and passes it to the `node-tls-client` session; e2e TLS and curl fetchers read `MOXFIELD_PROXY_URL` too.
- Added and exported `CloudflareBlockedError` (status `403`) for Cloudflare HTML block pages, used by both `MoxfieldFetcher` and `MoxfieldSession` (`startup`/`refresh`) so they are not reported as invalid sessions.
- MCP tool errors identify Cloudflare blocks with status `403` and an actionable cooldown/proxy hint.
