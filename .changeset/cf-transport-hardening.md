---
'moxfield-api': minor
---

feat(fetcher): harden transport against Cloudflare rate blocks

- Requests, session startup and refresh now send browser-like headers (`x-moxfield-version`, `Accept`, `Accept-Language`, `Origin`, `Referer`, `Sec-Fetch-*`, `sec-ch-ua`) with `MoxfieldApiOptions.headers` overrides.
- Added `MoxfieldApiOptions.throttle` (`minIntervalMs`, `maxConcurrency`) to space requests and cap concurrency; MCP enables a conservative throttle by default via `MOXFIELD_RATE_LIMIT_MS` / `MOXFIELD_MAX_CONCURRENCY` and `e2e` honors the same envs.
- `RetryFetcher` now uses exponential backoff with jitter for `429` (still honoring `Retry-After`) and never retries `403`.
- MCP and e2e TLS transports default to the `chrome_150` profile with a matching User-Agent, send a stable Chrome-like `headerOrder`, and accept `MOXFIELD_TLS_PROFILE` / `MOXFIELD_USER_AGENT` overrides.
