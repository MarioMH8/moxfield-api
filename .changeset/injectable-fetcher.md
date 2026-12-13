---
'moxfield-api': minor
---

Allow injecting the base fetch transport with `new MoxfieldApi({ fetcher })`. Every API module now builds its fetcher in the constructor instead of at module scope, so consumers can supply a Cloudflare-compatible transport (for example `node-tls-client` or a curl subprocess) when the library runs outside a browser.
