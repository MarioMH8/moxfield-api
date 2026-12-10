---
'moxfield-api': patch
---

fix(fetcher): send a browser-like `User-Agent` by default and throw a `MoxfieldError` (with status, statusText, content-type and a short body snippet) instead of a `SyntaxError` when Moxfield or Cloudflare answers with non-JSON, for example the HTML `403` served to datacenter IPs.
