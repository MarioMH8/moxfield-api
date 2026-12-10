# Architecture

## Public surfaces

`src/moxfield-api.ts` is the single public entry and is bundled by `tsdown` into `dist/moxfield-api.mjs` (+ `dist/moxfield-api.d.mts`).

| Surface                                                       | Responsibility                                                                                     |
|---------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|
| `deckList.findById(idOrUrl)`                                  | Fetches a deck by its Moxfield ID or a full deck URL; throws "not found" for unknown decks         |
| `deckList.export(idOrUrl, format)`                            | Fetches a deck's text export (`full`, `plaintext`, `mtga`, `mtgo`); resolves the deck first to read its `exportId` |
| `deckSearch.search(query, options)` / `deckSearch.searchTop`  | Searches decks (optionally filtered by commander) with pagination and sort (`recent`, `mostLiked`, `mostViewed`) |
| `cardsNamed.findByName(name, limit)` / `findFirstByName`      | Looks up card metadata by name                                                                      |
| `users.findById(username)` / `users.search` / `users.top`     | Looks up a public profile by exact user name, searches users (≥ 3-char filter), and lists top/spotlight users |

## Internals

- `src/fetcher/` — fetch helpers. `createMoxfieldFetcher` adds the browser User-Agent, parses JSON and maps failures to typed errors; `createMoxfieldTextFetcher` shares that request pipeline for `text/plain` endpoints and returns the body verbatim; `retry-fetcher` retries HTTP 429 with `Retry-After`-aware backoff.
- `zod` + `zod-fetch` validate API responses against schemas before returning typed results.

## Build output

`tsdown.config.ts` emits a single ESM bundle (`format: ['esm']`, no minification, no sourcemaps). `package.json` exposes `dist` only, with `exports['.']` pointing at the `.mjs` bundle and its `.d.mts` declaration file.
