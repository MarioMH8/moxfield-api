---
'moxfield-api': minor
---

feat: add deck export

- `MoxfieldApi#deckList.export(idOrUrl, format)` — fetches a deck as Moxfield's text export in `full`, `plaintext`, `mtga` or `mtgo` format. Accepts a public deck id or a deck URL and returns the raw `text/plain` body. The deck is resolved first to read its `exportId`, so each call costs two requests.
- `createMoxfieldTextFetcher` — a `text/plain` path that shares the browser User-Agent, 429 retry and typed `MoxfieldError` handling of the JSON fetcher.
