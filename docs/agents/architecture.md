# Architecture

## Public surfaces

`src/moxfield-api.ts` is the single public entry and is bundled by `tsdown` into `dist/moxfield-api.mjs` (+ `dist/moxfield-api.d.mts`).

| Surface                                                       | Responsibility                                                                                     |
|---------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|
| `deckList.findById(idOrUrl)`                                  | Fetches a deck by its Moxfield ID or a full deck URL; throws "not found" for unknown decks         |
| `deckList.export(idOrUrl, format)`                            | Fetches a deck's text export (`full`, `plaintext`, `mtga`, `mtgo`); resolves the deck first to read its `exportId` |
| `deckList.comments(idOrUrl, options)`                         | Fetches a paginated page of deck comments, with a configurable number of inline replies            |
| `deckList.replies(commentId, options)`                        | Fetches a paginated page of replies to a single comment                                             |
| `deckList.history(idOrUrl, options)`                          | Fetches a paginated page of deck changes (board, card, signed quantity delta, timestamp)            |
| `deckList.filter(idOrUrl, query)`                             | Runs a Scryfall-style query inside a deck and returns the matching card ids as a bare `string[]`     |
| `deckList.primer(idOrUrl)`                                    | Fetches the deck primer markdown; resolves the deck first because the endpoint needs its internal `id` |
| `deckSearch.search(query, options)` / `deckSearch.searchTop`  | Searches decks (optionally filtered by commander) with pagination and sort (`recent`, `mostLiked`, `mostViewed`) |
| `cardsNamed.findByName(name, limit)` / `findFirstByName`      | Looks up card metadata by name                                                                      |
| `users.findById(username)` / `users.search` / `users.top`     | Looks up a public profile by exact user name, searches users (≥ 3-char filter), and lists top/spotlight users |
| `hubs.list(options)`                                          | Lists the deck hubs (`cEDH`, `Casual`, …) with pagination and a case-insensitive substring `filter`; no single-hub read exists |
| `commander.gameChangers()` / `extraTurns()` / `massLandDenial()` | Fetches the Commander bracket card lists; each is unwrapped from its `uniqueCardId` record into a `CardType[]`          |
| `new MoxfieldApi({ fetcher })`                                | Optional base transport for every request (defaults to the global `fetch`); required outside a browser because Cloudflare rejects the Node/Bun TLS fingerprint |

## Internals

- `src/fetcher/` — fetch helpers. `createMoxfieldFetcher` adds the browser User-Agent, parses JSON and maps failures to typed errors; `createMoxfieldTextFetcher` shares that request pipeline for `text/plain` endpoints and returns the body verbatim; `retry-fetcher` retries HTTP 429 with `Retry-After`-aware backoff.
- Every API module receives the base transport in its constructor and wraps it with `createMoxfieldFetcher`, so `MoxfieldApi` can forward a custom `fetcher` to all of them.
- `zod` + `zod-fetch` validate API responses against schemas before returning typed results.

## Build output

`tsdown.config.ts` emits a single ESM bundle (`format: ['esm']`, no minification, no sourcemaps). `package.json` exposes `dist` only, with `exports['.']` pointing at the `.mjs` bundle and its `.d.mts` declaration file.
