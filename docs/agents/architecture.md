# Architecture

## Public surfaces

`tsdown` builds **three independent library entrypoints plus an MCP server binary**, and
`package.json` maps them:

| Subpath               | Source                | Output                                              |
|-----------------------|-----------------------|-----------------------------------------------------|
| `moxfield-api`        | `src/moxfield-api.ts` | `dist/moxfield-api.mjs` + `dist/moxfield-api.d.mts`; no dependencies |
| `moxfield-api/strict` | `src/moxfield-api.strict.ts` | `dist/moxfield-api.strict.mjs` + `dist/moxfield-api.strict.d.mts`; optional `zod` peer |
| `moxfield-api/schemas` | `src/schemas.ts` | `dist/schemas.mjs` + `dist/schemas.d.mts`; exports input/output Zod schemas and types, optional `zod` peer |
| MCP binary (`moxfield-api-mcp`) | `mcp/cli.ts` | `dist/mcp.mjs`, executable, needs the optional `@modelcontextprotocol/server` and `node-tls-client` peers |

The two API entrypoints expose the same class, methods and types (`moxfield-api/schemas` exports the schema values and types for both sides):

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
| `decks.bookmarks(internalId)`                                 | Lists one page of the bookmark lists that contain one deck; needs `auth`                                      |
| `decks.viewer(publicId)`                                      | Reads the signed-in viewer's state for one deck (`isOwner`, `isLiked`, `isPinned`, `isBookmarked` and card maps); needs `auth` |
| `decks.bulkEdit(publicId)`                                    | Reads the decklist text of each board for the bulk edit view; needs `auth`                                    |
| `decks.searchLiked / searchFollowed`                          | Runs the personal library searches with pagination; each returns a normal deck search page; need `auth`       |
| `decks.searchPersonal(options)`                               | Runs the personal search; each item adds the deck's `folder` to the deck search item (`PersonalDeckSearchType`); needs `auth` |
| `decks.searchBookmarked(options)`                             | Runs the bookmarked-decks search (`GET /v1/decks/bookmarked/search`) with pagination; needs `auth`            |
| `decks.folders(options)`                                      | Lists the folders of the signed-in library with pagination and a case-insensitive `filter`; needs `auth`      |
| `decks.list()`                                                | Fetches every deck of the signed-in account, including private and unlisted ones, with its folder and the pinned ids; needs `auth` |
| `decks.create(options)`                                       | Creates a deck (`POST /v3/decks`) with the editor's full payload and returns its `publicId`, imported card count and unresolved lines; needs `auth` |
| `decks.clone(publicId, options)`                              | Clones a public deck into the signed-in account (`POST /v2/decks/{publicId}/clone`) and returns its `id` and `publicId`; needs `auth` |
| `decks.importText(internalId, text, options)` / `importFile(internalId, file, options)` | Imports decklist text or a multipart file into a deck (`POST /v3/decks/{id}/import`, `/import-file`) and returns the deck after the import; needs `auth` |
| `decks.remotePreview(remoteUrl, options)`                     | Previews a deck hosted outside Moxfield (`POST /v2/decks/remote-preview`) as decklist text per board; no session needed |
| `decks.setPrimer(deck, content)` / `decks.setBracket(deck, options)` | Writes the deck primer markdown and sets or ignores the Commander bracket; both send the deck headers and need `auth` |
| `decks.setCardTags(deck, cardId, tags)` / `tags.*`                 | Replaces the tags of a board card and manages the account's card tags through `CardTagsApi` (`/card-tags`, `/v1/cards/tags`, `/v1/decks/{id}/tags`); needs `auth` |
| `decks.delete(internalId)`                                    | Deletes a deck (`DELETE /v1/decks/{id}`); rejects blank ids and needs `auth`; restoring is moderator-only and not exposed |
| `decks.pin` / `unpin` / `reorderPins` / `bookmark` / `unbookmark` | Pins, reorders and bookmarks decks (`/decks/pins`, `/v1/deck-bookmarks`); every mutation needs `auth` |
| `decks.createFolder` / `updateFolder` / `deleteFolder` / `addDeckToFolder` / `removeDeckFromFolder` | Manages the library folders and moves decks in and out (`/v1/deck-folders`, `/v1/deck-folders/{folderId}/decks/{deckId}`); needs `auth` |
| `decks.authorRequests` / `requestAuthor` / `acceptAuthorRequest` / `rejectAuthorRequest` / `removeAuthor` / `allowEditing` | Manages co-authors and their requests (`/v2/decks/author-requests`, `/v2/decks/{id}/authors...`); need `auth` |
| `decks.like` / `unlike` / `addComment`                        | Likes or unlikes a public deck (`POST /v1/decks/all/{publicId}/like` and `/unlike`) and adds a comment (`.../comments`); need `auth` |
| `comments.edit` / `delete` / `reply` / `like` / `unlike`      | Edits, deletes, replies to and reacts to comments (`/v1/comments/{commentId}...`); every call needs `auth` |
| `decks.addCard` / `updateCard` / `removeCard`                 | Adds, rewrites or removes one board card (`POST`/`PUT`/`DELETE /v2/decks/{id}/cards/{board}[/{cardId}]`); each sends `X-Public-Deck-ID` and `X-Deck-Version` and needs `auth` |
| `decks.setViewSettings` / `resetViewSettings` / `setMyViewSettings` / `resetMyViewSettings` | Saves or clears the deck's default view settings (`/v2/decks/all/{id}/view-settings`) and the viewer's own (`/v2/decks/{id}/view-settings`); all send the deck headers and need `auth` |
| `decks.update` / `setVisibility` / `saveBoards`               | Rewrites the deck settings (`DeckUpdateResultType`), changes its visibility (empty answer), or replaces every board with decklist text (`DeckBulkEditResultType`); all send the deck headers and need `auth` |
| `decks.moveCard(deck, source, cardId, target, options)`       | Moves copies between boards (`POST /v4/decks/{id}/{board}/cards/{cardId}/move-to/{targetBoard}`); needs `auth` |
| `decks.setCommanders(deck, options)` / `setCompanion` / `unsetCompanion` | Replaces the commander board (`PUT /v4/decks/{id}/commanders`) or fixes and clears the companion (`PUT`/`DELETE /v2/decks/{id}/cards/companions`); need `auth` |
| `decks.setFinish` / `setEdition` / `useCheapest` / `useCheapestCard` / `usePreferred` | Changes the finish, switches a card's printing and repoints the deck or one card to a cheaper or preferred printing; need `auth` |
| `decks.setCmcOverride` / `setManaCostOverride` / `setPrimaryTypeOverride` / `setColorIdentityOverride` (and their `unset*` twins) | Turns the card overrides on and off across `/v1` and `/v2`; need `auth` |
| `decks.includeColor(deck, uniqueCardId)` / `excludeColor`     | Moves one card in or out of the deck's colour identity (`POST /v1/decks/{id}/colors/{include\|exclude}/{uniqueCardId}`); needs `auth` |
| `decks.edhrec(publicDeckId, options)`                         | Reads the EDHREC recommendations of a public Commander deck (`POST /v2/decks/{publicId}/edhrec`, `/edhrec/for-user`); no session needed |
| `account.notificationPreferences()`                           | Reads the account's notification delivery preferences (`GET /v1/notifications/preferences`); needs `auth` |
| `account.updateProfile(options)` / `setProfileImage` / `deleteProfileImage` / `setBanner` / `deleteBanner` | Updates the signed-in public profile as JSON and uploads/deletes profile images as multipart form data; need `auth` |
| `account.setDateOfBirth` / `setCollectionVisibility` / `setContentPreferences` / `setViewSettings` / `setUserPreferences` | Writes the account date of birth and preferences; need `auth` |
| `account.startup()`                                           | Bootstraps the account context from the refresh cookie (profile, preferences, follows, muted users, wish list and its viewer state, Commander card lists, Commander bracket data), adopts the fresh bearer token and reports the rotated cookie; needs `auth` with a `refreshToken` |
| `collection.search(options)`                                  | Searches the signed-in account's collection (`GET /v1/collections/search`) with the page's filters and pagination, returning the items plus the per-rarity and per-provider totals; needs `auth` |
| `collection.searchPublic(publicId, options)`                  | Searches a public collection (`GET /v1/collections/search/{publicId}`) with the same filters, returning the items and the owner; no session needed |
| `collection.add(options)` / `update(id, options)` / `remove(id)` | Adds one card, edits one collection item or removes it under `/v1/collections`; `add` requires `cardId`, `cardLanguageId` and `quantity`, and `update` also requires `cardId` and `cardLanguageId`; both return the collection item and `remove` answers without a body; need `auth` |
| `collection.clear()` / `bulkRemove(options)` / `bulkMoveToTradeBinder(options)` / `bulkRemoveFromTradeBinder(options)` | Clears the collection and runs the bulk remove, move-to-binder and remove-from-binder calls; every endpoint answers without a body; need `auth` |
| `collection.importDeck(publicDeckId, options)` / `importProfile(userName, options)` | Imports a deck by its `publicId` through `/v1/collections/import-deck` or a TappedOut profile through `/v1/collections/import-profile` (JSON body, `format` defaults to `tappedOut`), sharing condition, language, quantity, game, notes, binder, pricing and format options; need `auth` |
| `collection.importFile(file, options)` | Sends a multipart collection file through `/v1/collections/import-file` with the same options mapped to Moxfield's `default*` query names; needs `auth` |
| `collection.download()` | Requests a short-lived token from `/v1/account/token/download` and downloads the collection text/binary body from `https://api.moxfield.com/v1/collections/download?access_token=...`, validating the host and accepted text content types; needs `auth` |
| `wishlist.get()`                                              | Reads the account's wish list (`GET /v3/wishlist`): the wish list deck plus the viewer's state for it; needs `auth` |
| `wishlist.preferredPrinting(uniqueCardId)`                    | Reads the preferred printing of one card (`GET /preferred-printings/{uniqueCardId}`) with its printing id, finish, timestamps and card; needs `auth` |
| `wishlist.preferredPrintings(options)`                        | Lists the account's preferred printings (`GET /preferred-printings`) with pagination and a name filter; needs `auth` |
| `wishlist.setPreferredPrinting(uniqueCardId, options)` / `removePreferredPrinting(uniqueCardId)` | Sets or removes the preferred printing of one card (`PUT`/`DELETE /preferred-printings/{uniqueCardId}`); both need `auth` |
| `wishlist.clearPreferredPrintings()` / `importFromCollection(options)` | Clears every preferred printing (`DELETE /preferred-printings`) or derives them from the collection (`POST /preferred-printings/import-from-collection?clearExisting=`); both need `auth` |
| `tradeBinders.list()`                                         | Lists every trade binder of the account (`GET /v1/trade-binders`); needs `auth` |
| `tradeBinders.get(publicId, options)`                         | Searches one trade binder (`GET /v1/trade-binders/{publicId}/search`) with the collection filters and returns the binder plus its cards; validates a non-object options value and a blank id before sending; needs `auth` |
| `tradeBinders.create(options)`                                | Creates a trade binder (`POST /v1/trade-binders`) and returns it; needs `auth` |
| `tradeBinders.update(id, options)` / `delete(id, options)`   | Edits or deletes one trade binder (`PUT`/`DELETE /v1/trade-binders/{id}`, with the optional `deleteCards` query flag); both need `auth` |
| `cards.search(query, options)`                                | Runs a Scryfall-style query against the public card search and returns one page of cards with the total |
| `cards.lookup(options)` / `cards.named(fuzzy, options)`        | Resolves one printing by name (optionally by set and collector number) and one card from a partial name |
| `cards.details(id)` / `cards.prices(id)`                       | Reads a card with every printing Moxfield knows for it, and the daily price history of one printing |
| `cards.editions(uniqueCardId)` / `cards.rulings(uniqueCardId)` | Lists every printing of one card and its official rulings |
| `cards.byId(id)` / `cards.bySet(set, collectorNumber)`         | Resolves one card from its Moxfield or Scryfall id, and from its set code and collector number |
| `cards.cheapestPrintings(uniqueCardIds)` / `cards.scan(name, options)` | Answers the cheapest printing per provider for a list of cards, and resolves the name a card scanner read |
| `cardsNamed.findByName(name, limit)` / `findFirstByName`      | Looks up card metadata by name                                                                      |
| `users.findById(username)` / `users.search` / `users.top`     | Looks up a public profile by exact user name, searches users (≥ 3-char filter), and lists top/spotlight users |
| `users.follows()` / `blocked()` / `muted()` / `followers` / `following` / `dashboard` | Reads the signed-in account relations or public follower pages and the dashboard feed; authenticated calls need `auth` |
| `users.follow(username)` / `unfollow(username)` / `block` / `unblock` / `mute` / `unmute` | Follows, blocks and mutes users; need `auth` |
| `hubs.list(options)`                                          | Lists the deck hubs (`cEDH`, `Casual`, …) with pagination and a case-insensitive substring `filter`; no single-hub read exists |
| `notifications.list(options)` / `unreadCount()` / `markAllRead()` / `setPreferences(preferences)` | Reads the signed-in notifications and writes them on `api2.moxfield.com`; need `auth` |
| `sets.list()`                                                 | Lists every set (`GET /sets`) with its code, name, type, card count and release date |
| `sets.upcoming()`                                             | Lists the announced sets (`GET /sets/upcoming`) with the same set shape |
| `sets.get(code)`                                              | Reads one set and its cards (`GET /sets/{code}`); rejects a blank code before sending |
| `tournaments.list(options)` / `tournaments.get(id)`           | Lists tournaments with format/date/player filters and reads one tournament with its participating decks; public |
| `packages.search(view, options)` / `packages.list()`         | Searches packages in public or account views, and reads the signed-in package dashboard; private views/list need `auth` |
| `packages.create` / `apply` / `pin` / `unpin` / `reorderPins` | Creates a package, applies it to a deck and manages pinned packages (`/v2/packages`, `/packages/pins`); `apply` uses public ids and pins use the internal package id; every mutation needs `auth` |
| `startup.anonymous()`                                         | Reads the public bootstrap (`GET /v1/startup/anonymous`) with `allLists` and `commanderBrackets`; no session needed |
| `curatedDecks.list` / `byUser` / `get` / `decks` / `viewer`   | Reads the signed-in account curated lists (former bookmarks), a user's lists, one list with its decks and the viewer state; all need `auth` |
| `curatedDecks.create` / `update` / `delete`                   | Creates, edits and deletes curated lists (`/v1/curated-decks`); every mutation needs `auth` |
| `curatedDecks.addDeck` / `removeDeck` / `like` / `unlike`     | Manages the decks inside a curated list and its likes (`/v1/curated-decks/{id}/decks`, `/like`); all need `auth` |
| `commander.gameChangers()` / `extraTurns()` / `massLandDenial()` | Fetches the Commander bracket card lists; each is unwrapped from its `uniqueCardId` record into a `CardType[]`          |
| `new MoxfieldApi({ fetcher })`                                | Optional base transport for every request (defaults to the global `fetch`); required outside a browser because Cloudflare rejects the Node/Bun TLS fingerprint |
| `new MoxfieldApi({ auth })`                                   | Optional session: `Authorization` + `X-Session-User` on every request; with a refresh token it renews before `expiration`, again on `401`, and reports the rotated cookie |

Both method entrypoints (`moxfield-api` and `moxfield-api/strict`) export the
same `MoxfieldError`, `NotFoundMoxfieldError`, `RateLimitedMoxfieldError`,
`UnauthenticatedMoxfieldError`, the `MoxfieldAuthOptions` type, the
`ResponseReader` type, the response types and every API option type: the
generated types live under `src/schemas/{input,output}/**/*.types.ts` and are
re-exported through the `src/schemas/types.ts` type-only barrel.
Schema values (`*Schema`) are **not** exported from either method entrypoint;
`moxfield-api/schemas` is the only public surface that publishes them, together
with their types.

## The reader seam

`src/api/contracts.ts` names every endpoint and its response type. `MoxfieldApi`
builds a `ResponseReader` from the configured transport in `createReader()` and
hands it to every API class; the classes only build a URL and call
`reader.json(contract, url, init)` (or `reader.text(url, init)`). What happens
with the body is the only difference between the entrypoints:

- `moxfield-api` uses `src/reader/json.reader.ts`: parses JSON and casts to the
  contract type. Moxfield timestamps arrive as strings, so a `JSON.parse`
  reviver turns the keys listed in `src/schemas/output/date-keys.ts` into `Date`.
- `moxfield-api/strict` overrides `createReader()` to return
  `src/reader/strict.reader.ts`, which parses the body against the zod schema
  the contract maps to in `src/reader/contract-schemas.ts`. That registry is
  typed with `ContractSchemas`, so a missing endpoint or a schema whose output
  does not match the contract is a compile error. The same reader validates
  method inputs before sending a request through `validateInput()`, which maps
  method contracts to the Zod schemas in `src/schemas/input/contracts.ts`. The
  default `JsonReader` implements `validateInput()` as a no-op.

`src/fetcher/` holds the shared pipeline: `createMoxfieldFetcher` adds the
browser User-Agent, attaches the session headers, renews once on `401`, parses
JSON (with the optional reviver) and maps failures to typed errors;
`createMoxfieldTextFetcher` shares it for `text/plain` endpoints;
`retry-fetcher` retries HTTP 429 with `Retry-After`-aware backoff.
`src/auth/` holds the session that turns `MoxfieldAuthOptions` into headers and
performs the refresh.

## Validation policy

- `moxfield-api` validates nothing beyond the defensive `Input`, `Pagination`
  and `Query` checks in the API classes: it parses JSON and casts to the contract
  type, so a payload that stops matching its type reaches the caller. Unknown
  option fields and unchecked enum/range values pass through as before.
- `moxfield-api/strict` validates inputs and responses with the schemas as
  written: objects are `z.strictObject` (unknown fields fail), optional fields
  accept explicit `undefined` but reject `null` unless the schema is nullable,
  and every enum is the union of its known values. There is no `NODE_ENV`-
  dependent mode, so a consumer gets the same behaviour in tests and in
  production.
- Input validation runs in `/strict` after the existing defensive checks, so
  the existing `TypeError`/`RangeError` messages stay intact. Invalid input that
  only the input schema catches (unknown fields, enums not checked by the API
  classes, bad option types) throws the schema's `ZodError` before any request
  is sent. `decks.importFile()` accepts a `Blob`/`File`; `DeckCardMoveOptions`
  validates its printing arrays with the output `PrintCardType` schema.
- The drift alarm therefore lives in the test suite, which is what runs `/strict`
  against recorded fixtures and against the live API (`bun run test:e2e`).

## Schemas and types

`src/schemas/` is the schemas domain, separate from `src/api/`:

- `src/schemas/output/` holds the response Zod schemas.
- `src/schemas/input/` holds the request/option Zod schemas. They are pure
  validation schemas: no trimming, coercion or defaults that would change the
  value the API receives. `src/schemas/input/contracts.ts` is not public: the
  strict input contracts are internal, while the option schemas are exported
  through the public entrypoint. The contract names live in the zod-free
  `src/schemas/input/contract-names.ts` so the default entrypoint declaration
  can type `ResponseReader.validateInput()` without importing zod.
- `src/schemas.ts` is the public `moxfield-api/schemas` entrypoint. It
  re-exports both schema trees and their types.
- `src/schemas/types.ts` is the single type-only barrel for both sides.
- `src/schemas/parity.ts` keeps every schema's `parse` output aligned with its
  generated type.

One folder may hold several pairs (`hub/hub.schema.ts` and
`hub/hub-item.schema.ts`). The type is **generated** from the schema and is the
source of truth for the public API:

```bash
bun run types:generate   # rewrites the generated files
bun run types:check      # fails when the committed files are out of date (CI)
```

`scripts/generate-types.ts` walks every `*.schema.ts` in `src/schemas/input`
and `src/schemas/output` and emits:

| File                          | Content                                                         |
|-------------------------------|-----------------------------------------------------------------|
| `src/schemas/{input,output}/**/*.types.ts` | One literal type per schema, referencing sibling types by name |
| `src/schemas/types.ts`        | Type-only barrel; the entrypoints import types from here         |
| `src/schemas/output/date-keys.ts` | Property names the default reader converts into `Date`       |
| `src/schemas/parity.ts`       | `ReturnType<typeof Schema.parse>` must equal the generated type  |

`src/schemas/output/deck-comment/deck-comment.types.ts` is hand-written: it is recursive
and its fields carry the documentation of Moxfield's reply semantics. The parity
file keeps it aligned.

The generated files are excluded from ESLint; `types:check` owns their content.
Types must be imported from `src/schemas/types` (never from a schema barrel),
because the schema barrels pull the zod modules into the type graph of the
default entrypoint. `src/api/` contains no option or schema definitions; it
only imports the generated types.

`mcp/` is a separate consumer of the library: it imports `src/` through the
`@lib/*` path alias (for example `@lib/moxfield-api` and granular schema modules
under `@lib/schemas/input/...` or `@lib/schemas/output/...`) instead of relative
paths. MCP tools reuse the shared input option schemas, enums, `DeckReference`
and pagination fields; `mcp/tools` keeps only MCP-specific wrappers: flat tool
arguments, `detail`/`fields` projections, `searchTop.limit`, base64
`importFile` payloads and the permissive `printingData` for board-card moves.
Field descriptions for LLM JSON Schemas come from the shared `.describe()`
annotations.

## Build output

`tsdown.config.ts` runs one build per entrypoint on purpose: a shared chunk would
carry the zod schema declarations into the declaration file of the entrypoint
that has no zod. The default entry must build to a `.d.mts` with no imports at
all — `grep -c '^import' dist/moxfield-api.d.mts` returning `0` is the guard.
The `./schemas` entry is independent as well, so zod values and declarations
never leak into the default or strict entrypoints.

`dependencies` is empty. `zod` is an **optional peer** for `/strict` and
`./schemas`; the MCP binary uses two more optional peers:
`@modelcontextprotocol/server` (the SDK) and `node-tls-client` (the
Cloudflare-capable transport). The binary authenticates
from a JSON session file captured manually from browser DevTools; the rotated
refresh token is written back atomically through `onRefresh`.
