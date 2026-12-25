# moxfield-api

## 3.0.0

### Major Changes

- fe815a6: fix(collection,wishlist,trade-binders): align contracts with the live API

  **Breaking changes** to the collection, wishlist and trade binder surface: `collection.add()` requires `cardLanguageId`, `collection.update()` requires `cardId`, `cardLanguageId` and `quantity`, `collection.importDeck()` takes the deck `publicId`, and `wishlist.preferredPrinting()` returns the preferred-printing entry type instead of a card edition.
  - `collection.add()` now requires `cardLanguageId`, and `collection.update()` requires `cardId`, `cardLanguageId` and `quantity`, matching the live API.
  - `collection.importDeck(publicDeckId, options)` sends the deck `publicId` as `publicDeckId`; `collection.importFile()` maps its options to Moxfield's `default*` query names and exposes the import `format`; `collection.importProfile()` posts a JSON body with the mapped options and defaults `format` to `tappedOut` (the only profile source Moxfield supports).
  - `collection.download()` requests a short-lived token from `/v1/account/token/download` and downloads the CSV with `access_token` in the query, instead of sending the session bearer to the legacy host.
  - Collection search/public search, collection item, trade binder, trade binder search and preferred printing schemas and fixtures now follow the live payload shapes, accepting optional `hasMore`/`searchSessionId` and empty-page totals where Moxfield omits them.
  - `wishlist.preferredPrinting()` returns `PreferredPrintingType` with `cardId`, `finish`, timestamps and the full card; the MCP `get_preferred_printing` projection keeps those fields.
  - `CollectionImportTypeSchema` now validates the live `isSuccessful` flag and per-line error objects.

- 114e38b: feat(mcp): persist the MCP auth session file and remove the login CLI
  - The `moxfield-api-mcp` binary reads a JSON session file from `MOXFIELD_AUTH_FILE`, `--auth-file <path>` or the platform config path, validates `refreshToken`/`userId`, and starts in public mode when the file does not exist. Invalid files fail fast without printing token values.
  - The rotated refresh token reported by `onRefresh` is written back atomically with mode `0600`, preserving the other fields of the file.
  - **Breaking:** the `moxfield-api login` binary, its `login` script, the `src/login` implementation and tests, and the optional `playwright-core` peer are removed. Capture the session manually from browser DevTools as documented in `DOCUMENTATION.md`; the auth file format is unchanged.

- 3f3856a: feat!: make zod and response validation optional behind `moxfield-api/strict`

  The package no longer depends on `zod` or `zod-fetch`. Responses are parsed from
  JSON and cast to the published types; the same API is also exported from
  `moxfield-api/strict`, where every response is validated against its zod schema.
  `zod` is now an optional peer dependency and `dependencies` is empty.
  - **New entrypoint** `moxfield-api/strict`: same class, same methods, same types;
    a malformed payload throws a `ZodError` instead of being cast.
  - **`zod` is optional**: `moxfield-api` works with no validation library
    installed. Its declaration file no longer imports `zod`, so consumers without
    the package installed can typecheck and run the default entrypoint
    (`dist/moxfield-api.d.mts` drops from 215 KB to 32 KB).
  - **`zod-fetch` is removed**: the strict entrypoint inlines the single
    `schema.parse(await fetcher(...))` call.
  - **`moxfield-api/strict` validates the schemas as written**: unknown fields and
    unknown enum values (board types, set types, rarities, finishes, visibility,
    colours, legality formats) are rejected with a `ZodError`. Tolerance lives in
    the default entrypoint, which validates nothing. There is no
    `NODE_ENV`-dependent mode any more: the same payload passes or fails
    regardless of the consumer's environment. When Moxfield adds a field,
    `/strict` fails until the schema models it; the integration suite is where
    that fires first.
  - **`isTest`, `testStrict` and `testRelaxed` leave the runtime path**: a
    published package cannot change its validation based on somebody else's
    `NODE_ENV`, and `/strict` used to accept any string where the type promised a
    union.
  - **Schemas are no longer exported**: `*Schema` values leave the public API. Only
    the response types, the error classes and the API classes remain. Import them
    from `moxfield-api/strict` if you need to validate payloads yourself — that is
    no longer possible through the package.
  - **Types are generated from the schemas** and are independent from `zod`:
    `bun run types:generate` rewrites `src/schema/**/*.types.ts` and CI fails when
    they are out of date. `DeckListType` and friends are now literal types that
    reference each other by name instead of `z.infer`.
  - **The strict suite found real drift**: `viewSettings.collectionStyle` is now
    part of `ViewSettingsType`, so a real deck keeps validating against its schema.
  - **Request-side validation no longer throws `ZodError`**: invalid arguments
    (empty query, empty comment id, empty user name, unsupported export format,
    unknown sort direction, short user filter, out-of-range `pageNumber` or
    `pageSize`) throw a `TypeError` before any request is made.

  Dates stay `Date` in both entrypoints: the default entrypoint rebuilds the
  timestamp keys (`createdAtUtc`, `lastUpdatedAtUtc`, `updatedAtUtc`,
  `userSinceUtc`, `released_at`) inside `JSON.parse`, and the strict one uses
  `z.coerce.date()`. `bookmarkCount` is still coerced with `z.coerce.number()` in
  the strict entrypoint, so a string payload is accepted there but not in the
  default one.

  Breaking changes: the default entrypoint no longer validates responses,
  `*Schema` values are no longer importable from the package, and the strict
  entrypoint now rejects fields and enum values it does not model.

### Minor Changes

- 66b0460: feat(schemas): define Zod input schemas and unify generated types

  Public input options now come from Zod schemas under `src/schemas/input/` instead of hand-written interfaces in `src/api/`. The type generator covers input and output schemas, writes a single type barrel and parity guard, and preserves the existing public option type names.

- c9e33f1: feat(schemas): expose input and output schemas through `moxfield-api/schemas`

  Add a third public entrypoint built as an independent bundle from `src/schemas.ts`. It exports the input and output Zod schemas and their types and requires the optional `zod` peer; the default entrypoint remains zod-free and its declaration file stays import-free.

- 7a7464c: feat(strict): validate inputs before requests in `moxfield-api/strict`

  `moxfield-api/strict` now validates every method's positional arguments and options against the shared Zod input contracts before sending a request. Existing defensive `TypeError`/`RangeError` checks are preserved; schema-only validation failures throw `ZodError`. The default entrypoint remains permissive and zod-free.

- 76d617f: feat(mcp): harden deck id handling and enrich bulk edit output
  - Deck id fields now state whether they expect the internal `id` or the `publicId`, and `list_my_decks` explains both identifiers.
  - `delete_deck` resolves the deck in the signed-in library first, rejects `publicId` values and public URLs with an actionable error, supports `dryRun: true` to preview the target, and returns the deleted deck's name.
  - `get_deck_bulk_edit` also returns `commanders` and `partners` decklist lines read from the full deck while keeping `boards` unchanged for `save_deck_boards`.
  - `set_deck_primer` and `save_deck_boards` descriptions clarify their inputs.

- b149a32: feat: close the authenticated session
  - `MoxfieldApi#account.logout()` — closes the current session (`POST /v2/account/logout`). The refresh cookie it invalidates stops working.
  - `MoxfieldApi#account.logoutEverywhere()` — revokes every session of the account, including other devices (`POST /v1/account/logout-everywhere`).
  - Both need `auth` and throw `UnauthenticatedMoxfieldError` without a session, before sending anything; both resolve with nothing because Moxfield answers `204 No Content`.
  - The reader gains `empty()`, so a request whose success carries no body is neither parsed as JSON nor validated as one.

- 2270a7f: feat(account): read notification preferences
  - `account.notificationPreferences()` reads `GET /v1/notifications/preferences` and returns the notification channels of the signed-in account.
  - Adds the `get_notification_preferences` MCP tool.

- 2577bc1: feat(account): write birth date and account preferences
  - `account.setDateOfBirth(dateOfBirth)`, `setCollectionVisibility(visibility)`, `setContentPreferences(matureContentPref)`, `setViewSettings(settings)` and `setUserPreferences(preferences)`.
  - Payloads follow the web client (`{ dateOfBirth }`, `{ visibility }`, `{ matureContentPreference }`, settings map and preferences map); all need `auth` and validate on `/strict`.

- 3b15282: feat(account): upload and delete profile images and banners
  - `account.setProfileImage(file)` / `deleteProfileImage()` manage the avatar (`/v1/users/profile/image`).
  - `account.setBanner(file)` / `deleteBanner()` manage the profile banner (`/v1/users/profile/background-image`).
  - Uploads send multipart form data preserving the boundary; all four need `auth`.

- 63fc39d: feat: start the authenticated account context
  - `MoxfieldApi#account.startup()` — bootstraps the whole account context in one request (`POST /v1/startup/authenticated`) from the refresh cookie: session credentials, profile, preferences, follows, wish list and the Commander card lists. Needs `auth` with a `refreshToken`; without one it throws `UnauthenticatedMoxfieldError` before making any request.
  - The session adopts the fresh bearer token and the rotated refresh cookie the answer carries, so every later request uses the new token and `onRefresh` receives the value to persist.
  - New exported type: `AccountContextType`. `refresh.preferences` and `refresh.view_settings` are typed as records because Moxfield owns their keys.
  - Both entrypoints expose the method and types; `moxfield-api/strict` validates the answer against the new `AccountContextSchema`.

- 794fcd0: feat(account): update the public profile
  - `account.updateProfile(options)` sends `PUT /v1/users/profile` as JSON with `displayName`, `location`, `preferredPronouns` and `profile` when set.
  - Options are validated on `/strict`, and the mutation requires `auth`.

- b655c3d: feat(startup): read the anonymous bootstrap with MCP tool
  - Added `startup.anonymous()` with `AnonymousStartupType` covering `allLists` and `commanderBrackets`.
  - Added contract, strict schema, fixture, tests and the `get_anonymous_startup` MCP tool.

- 779a69f: Add an optional `auth` session to `new MoxfieldApi({ auth })`. Every request then sends `Authorization: Bearer <access_token>` and `X-Session-User: <user_id>`, and with a `refreshToken` the library renews the session on the next request or after a `401`, retries once, and reports the rotated refresh token through `onRefresh`. A `401` without a usable session now throws `UnauthenticatedMoxfieldError`.
- a7b6eee: feat: manage card tags and recent tag suggestions
  - `MoxfieldApi#decks.setCardTags(deck, cardId, tags)` — replaces the tags of one board card (`PUT /v2/decks/{id}/cards/{cardId}/tags`) with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. The answer is the list of tags the card now carries.
  - `MoxfieldApi#tags.list(options)` — lists one page of the account's card tags (`GET /card-tags`), filterable by deck, name and pricing provider.
  - `MoxfieldApi#tags.update(id, options)`, `rename(oldName, newName)`, `delete(id, options)`, `deleteAll()`, `deleteGlobal()` and `deleteDeck(internalId)` manage the tags; every call needs `auth`.
  - `MoxfieldApi#tags.recentCardTags()` and `recentDeckTags(internalId)` read the most recent tag names (`GET /v1/cards/tags`, `GET /v1/decks/{id}/tags`).
  - New exported types: `CardTagType`, `CardTagDeckType`, `CardTagPageType`, `CardTagNamesType`, `RecentTagsType`, `CardTagsOptions`, `CardTagUpdateOptions` and `CardTagDeleteOptions`.

- 2b2e8c5: feat: read a card page and its price history
  - `cards.details()` reads `GET /v2/cards/details/{id}`: the card plus every printing Moxfield knows for its `uniqueCardId`.
  - `cards.prices()` reads `GET /v2/cards/{id}/prices`: one point per day, with the provider prices Moxfield had that day.
  - `CardEditionType` and `CardPricePointType` are exported from both entrypoints and validated by `moxfield-api/strict` with `CardEditionSchema` and `CardPricePointSchema`.

- 7b178ab: feat: list the printings and the rulings of a card
  - `cards.editions()` lists every printing of a `uniqueCardId` through `GET /v3/cards/editions/{uniqueCardId}`.
  - `cards.rulings()` lists the official rulings of a `uniqueCardId` through `GET /v3/cards/rulings/{uniqueCardId}`; a card without rulings answers an empty list.
  - `CardRulingType` is exported from both entrypoints and validated by `moxfield-api/strict` with `CardRulingSchema`.

- 1c9e8c1: feat: resolve cards by id, by set and from a scan
  - `cards.byId()` and `cards.bySet()` answer one card through `GET /v1/cards/{id}` and `GET /v1/cards/{setCode}/{collectorNumber}`, unwrapped from the `card` field.
  - `cards.cheapestPrintings()` answers the cheapest printing per provider for a list of `uniqueCardId`s through `GET /v1/cards/cheapest-printings`, sent as one comma-separated request.
  - `cards.scan()` resolves the name a card scanner read through `GET /v1/card-scanning/lookup` and returns the card with the kind of match (`exact`, `set` or `fallback`); a `collectorNumber` requires a `set`.
  - `CardScanType` and `CardScanOptions` are exported from both entrypoints; `moxfield-api/strict` validates the scan answer with `CardScanSchema`.

- f65e7c4: feat: resolve a single card by name
  - `cards.lookup()` resolves one printing through `GET /v2/cards/lookup`, narrowed with an optional set code and collector number, and answers the card itself.
  - `cards.named()` resolves a card from a partial name through `GET /v2/cards/named`, the fuzzy match behind the deck editor's card box, optionally restricted to one set.
  - `CardLookupOptions` and `CardNamedOptions` are exported from both entrypoints; `moxfield-api/strict` validates both answers with `CardSchema`.

- 027b3a4: feat: search cards with Scryfall syntax
  - `cards.search()` runs a Scryfall-style query against `GET /v2/cards/search` and returns one page of cards with `data`, `hasMore` and `totalCards`. The endpoint pages with `page`, so the option is `pageNumber` and there is no page size to configure.
  - `CardSearchType` and `CardSearchOptions` are exported from both entrypoints; `moxfield-api/strict` validates the page against `CardSearchSchema`.

- 511ee66: feat(fetcher): support proxies and surface Cloudflare blocks explicitly
  - MCP accepts `--proxy <url>` / `MOXFIELD_PROXY_URL` and passes it to the `node-tls-client` session; e2e TLS and curl fetchers read `MOXFIELD_PROXY_URL` too.
  - Added and exported `CloudflareBlockedError` (status `403`) for Cloudflare HTML block pages, used by both `MoxfieldFetcher` and `MoxfieldSession` (`startup`/`refresh`) so they are not reported as invalid sessions.
  - MCP tool errors identify Cloudflare blocks with status `403` and an actionable cooldown/proxy hint.

- af237b1: feat(fetcher): harden transport against Cloudflare rate blocks
  - Requests, session startup and refresh now send browser-like headers (`x-moxfield-version`, `Accept`, `Accept-Language`, `Origin`, `Referer`, `Sec-Fetch-*`, `sec-ch-ua`) with `MoxfieldApiOptions.headers` overrides.
  - Added `MoxfieldApiOptions.throttle` (`minIntervalMs`, `maxConcurrency`) to space requests and cap concurrency; MCP enables a conservative throttle by default via `MOXFIELD_RATE_LIMIT_MS` / `MOXFIELD_MAX_CONCURRENCY` and `e2e` honors the same envs.
  - `RetryFetcher` now uses exponential backoff with jitter for `429` (still honoring `Retry-After`) and never retries `403`.
  - MCP and e2e TLS transports default to the `chrome_150` profile with a matching User-Agent, send a stable Chrome-like `headerOrder`, and accept `MOXFIELD_TLS_PROFILE` / `MOXFIELD_USER_AGENT` overrides.

- f4fd525: feat(collection): clear and bulk collection operations

  `collection.clear()` deletes the whole signed-in collection, `collection.bulkRemove()` removes many collection items, `collection.bulkMoveToTradeBinder()` moves them into a trade binder and `collection.bulkRemoveFromTradeBinder()` takes them out of one. Each endpoint has its input contract, default MSW handler, tests and documentation; empty id lists and blank ids are rejected before any request.

- 2668edc: feat(collection): download the collection from the legacy host

  `collection.download()` fetches `https://api.moxfield.com/v1/collections/download` and returns the body verbatim. The reader validates the `api.moxfield.com` host and accepts only plain text, CSV or binary responses, so an HTML challenge fails with `MoxfieldError`. The method needs a session and has a fixture, default MSW handler, tests and documentation.

- ef88fb1: feat(collection): import decks and public profiles

  `collection.importDeck(deckId, options)` and `collection.importProfile(userName, options)` post to `/v1/collections/import-deck` and `/v1/collections/import-profile` with the shared condition, language, trade binder and pricing query options, returning the imported count and unresolved lines. Both need a session, have input contracts, a fixture, default MSW handlers, tests and documentation.

- fa5d978: feat(collection): import collection files

  `collection.importFile(file, options)` posts multipart form data to `/v1/collections/import-file`, keeps the `File` name or defaults to `collection.txt`, and sends the shared import query options. It needs a session, has its input contract, default MSW handler, tests and documentation.

- f659e52: feat(collection): read the collection and public collections

  `collection.search()` and `collection.searchPublic()` expose `GET /v1/collections/search` and its public twin with the page's filters, pagination and totals. Each endpoint has its output schema, its input options schema (validated by `moxfield-api/strict`), a fixture and a default MSW handler; the collection item passes `deck` and `tradeBinder` through untyped because Moxfield sends its own summary object there.

- 1312d73: feat(collection): add, update and remove collection items

  `collection.add()` posts one card to `POST /v1/collections` with the collection editor fields and the optional `setPrefPrinting` query flag, `collection.update(id, options)` edits one item with `PUT /v1/collections/{id}`, and `collection.remove(id)` deletes it. Each endpoint has its input contract, fixture, default MSW handler, tests and documentation. The authenticated calls fail with `UnauthenticatedMoxfieldError` without a session, and `update()` rejects an empty options object.

- 26c604d: docs(curated-decks): cover fixtures and document the curated lists surface
  - Added strict coverage for the created response and folder entries.
  - Documented curated lists in README/DOCUMENTATION and noted that episodes are creator/editorial-only.

- 223ff3f: feat(curated-decks): manage decks and reactions in curated lists
  - Added `curatedDecks.addDeck()`, `removeDeck()`, `like()` and `unlike()` with strict input contracts and tests.

- b40ab3d: test(e2e): cover curated lists against the live authenticated API
  - Added an authenticated lifecycle test for curated list create/read/update/deck membership/viewer/delete with cleanup.

- 910a1b7: feat(curated-decks): read curated lists and their decks
  - Added `curatedDecks.list()`, `byUser()`, `get()`, `decks()` and `viewer()` with contracts, strict schemas, fixtures and tests.

- 008380d: feat(curated-decks): create, update and delete curated lists
  - Added `curatedDecks.create()`, `update()` and `delete()` with input contracts, tests and documentation.

- b89e927: feat: manage deck co-authors and their requests
  - `MoxfieldApi#decks.authorRequests()` — lists pending co-author requests (`GET /v2/decks/author-requests`), each with the `deck` and the `user`.
  - `MoxfieldApi#decks.requestAuthor(deck, userName)` — sends a co-author request and returns the invited author.
  - `MoxfieldApi#decks.acceptAuthorRequest(internalId)` / `rejectAuthorRequest(internalId)` / `removeAuthor(deck, userName)` / `allowEditing(deck)` — manage the pending request and the deck's authors.
  - New exported types: `DeckAuthorRequestType`, `DeckAuthorRequestsType`.

- b9453d1: feat: add, update and remove cards of a deck board
  - `MoxfieldApi#decks.addCard(deck, board, options)` — adds copies of one card to a board (`POST /v2/decks/{id}/cards/{board}`). The answer is the new board card under `card`, the recalculated `autoBracket` and the passive maps the deck editor keeps next to it.
  - `MoxfieldApi#decks.updateCard(deck, board, cardId, options)` — rewrites the fields of one board card (`PUT /v2/decks/{id}/cards/{board}/{cardId}`): quantity, finish, the foil/alter/proxy flags and the CMC, mana cost and colour overrides. Only the fields passed travel in the payload and a `null` override clears it.
  - `MoxfieldApi#decks.removeCard(deck, board, cardId)` — removes one card from a board (`DELETE /v2/decks/{id}/cards/{board}/{cardId}`) and reports the recalculated `autoBracket`.
  - Every card mutation takes a deck handle (`id`, `publicId`, `version`, the three values `deckList.findById()` returns) and sends Moxfield's optimistic-concurrency headers `X-Public-Deck-ID` and `X-Deck-Version`.
  - New types: `DeckReference`, `DeckCardAddOptions`, `DeckCardUpdateOptions`, `DeckCardMutationType` and `DeckCardRemovalType`.

- ce49aa6: feat: move cards and fix the commanders of a deck
  - `MoxfieldApi#decks.moveCard(deck, source, cardId, target, options)` — moves copies of one card between boards (`POST /v4/decks/{id}/{board}/cards/{cardId}/move-to/{targetBoard}`), with the quantity in the query string and the printing data the caller wants to keep per board. The answer carries the card on both boards and the recalculated bracket.
  - `MoxfieldApi#decks.setCommanders(deck, options)` — replaces the commander board (`PUT /v4/decks/{id}/commanders`) with the commander, its partner and the oathbreaker signature spells, and returns the deck in full.
  - `MoxfieldApi#decks.setCompanion(deck, cardId)` — fixes the companion (`PUT /v2/decks/{id}/cards/companions`) and returns it as a board card; `unsetCompanion(deck)` clears it (`DELETE`) without a payload.
  - Every method sends `X-Public-Deck-ID` and `X-Deck-Version` and throws `UnauthenticatedMoxfieldError` without a session.
  - New types: `DeckCardMoveOptions`, `DeckCommandersOptions`, `DeckCardMoveType` and `DeckCommandersType`.

- e7d649c: feat: override a card's colours, mana and type, and read EDHREC suggestions
  - `MoxfieldApi#decks.edhrec(publicDeckId, options?)` — reads the EDHREC recommendations of a Commander deck (`POST /v2/decks/{publicId}/edhrec`, or `/edhrec/for-user` with `forUser`). It works for any public deck, so it needs no session, and the answer is the suggestion list sorted by score.
  - `MoxfieldApi#decks.includeColor()` / `excludeColor(deck, uniqueCardId)` — counts a board card towards the deck's colour identity or leaves it out.
  - `MoxfieldApi#decks.setCmcOverride()` / `unsetCmcOverride()`, `setManaCostOverride()` / `unsetManaCostOverride()` and `setPrimaryTypeOverride()` / `unsetPrimaryTypeOverride()` — turn the mana value, mana cost and primary type overrides of one card on and off.
  - `MoxfieldApi#decks.setColorIdentityOverride(deck, cardId, colors)` / `unsetColorIdentityOverride()` — rewrite or clear the colour identity override of one card.
  - New types: `DeckEdhrecOptions` and `DeckEdhrecType`.

- 250f7b1: feat: change the printing and finish of a deck card
  - `MoxfieldApi#decks.setFinish(deck, cardId, finish)` — changes the finish of one board card (`POST /v2/decks/{id}/cards/{cardId}/finish`) and returns the updated card.
  - `MoxfieldApi#decks.setEdition(deck, cardId, options)` — switches a board card to another printing (`PUT /v2/decks/{id}/cards/{cardId}/edition`) with the finish and alter flag, and returns the updated card.
  - `MoxfieldApi#decks.useCheapest(deck, options?)` — repoints every card of the deck to its cheapest printing (`POST /v3/decks/{id}/use-cheapest`), with the affiliate to price against.
  - `MoxfieldApi#decks.useCheapestCard(deck, cardId, options?)` — repoints one card (`POST /v2/decks/{id}/cards/{cardId}/use-cheapest`) and returns the printing it now carries.
  - `MoxfieldApi#decks.usePreferred(deck)` — repoints every card to the viewer's preferred printing (`POST /v3/decks/{id}/use-preferred`).
  - New exported type: `DeckCardEditionOptions` and `DeckCheapestOptions`.

- c6fd326: feat: clone and preview remote decks
  - `MoxfieldApi#decks.clone(publicId, options)` — clones a public deck into the signed-in account (`POST /v2/decks/{publicId}/clone`). The clone takes its own `name`; `includePrimer` and `includeTags` default to `false`. The answer carries the clone's `id` and `publicId`; the full deck is read with `deckList.findById(clone.publicId)`. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.
  - `MoxfieldApi#decks.remotePreview(remoteUrl, options)` — reads a deck hosted on a site Moxfield imports from (Archidekt) through `POST /v2/decks/remote-preview` and returns its decklist text per board, its commander, the provider and the unresolved lines. It writes nothing, so it works without a session.
  - New exported types: `DeckCloneOptions`, `DeckCloneResultType`, `DeckRemotePreviewOptions` and `DeckRemotePreviewType`.

- 124a7e2: feat: comment on decks and react to comments
  - `MoxfieldApi#decks.addComment(publicId, text)` — adds a comment to a public deck (`POST /v1/decks/all/{publicId}/comments`) and returns the new comment.
  - New `MoxfieldApi#comments` class: `edit(commentId, text)`, `delete(commentId, options)`, `reply(commentId, text)`, `like(commentId)` and `unlike(commentId)` over `/v1/comments/{commentId}...`. Every call needs `auth`.
  - New exported type: `CommentDeleteOptions`.

- d278d12: feat: create decks
  - `MoxfieldApi#decks.create(options)` — creates a deck (`POST /v3/decks`) with the deck editor's payload: the required `name`, `format` and `visibility`, plus the commander and partner printings, the signature spells, the folder, the pricing provider and the initial decklist text. `undefined` optional fields are left out of the body.
  - The answer is a new `DeckCreateType`: the `publicId` of the new deck, the new deck itself (`deck`), `totalImportedCount`, the cards per board (`boardSummary.boardCounts`) and the lines that could not be resolved (`errors`).
  - Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.
  - New exported types: `DeckCreateOptions` and `DeckCreateType`.

- 62f6437: feat: delete decks
  - `MoxfieldApi#decks.delete(internalId)` — deletes one deck (`DELETE /v1/decks/{id}`); rejects blank ids and needs `auth`.

- 0892f81: feat: add deck export
  - `MoxfieldApi#deckList.export(idOrUrl, format)` — fetches a deck as Moxfield's text export in `full`, `plaintext`, `mtga` or `mtgo` format. Accepts a public deck id or a deck URL and returns the raw `text/plain` body. The deck is resolved first to read its `exportId`, so each call costs two requests.
  - `createMoxfieldTextFetcher` — a `text/plain` path that shares the browser User-Agent, 429 retry and typed `MoxfieldError` handling of the JSON fetcher.

- 35c0ae0: feat: add deck comments, history, card filter and primer
  - `MoxfieldApi#deckList.comments(idOrUrl, options)` — paginated deck comments with `replyCount` inline replies, `sortDirection` and recursive `DeckCommentType.replies`.
  - `MoxfieldApi#deckList.replies(commentId, options)` — paginated replies to a single comment.
  - `MoxfieldApi#deckList.history(idOrUrl, options)` — paginated deck change history with `boardFilter`, signed `quantityDelta`, timestamps and a full `CardType` per entry.
  - `MoxfieldApi#deckList.filter(idOrUrl, query)` — Scryfall-style in-deck card filter returning the matching card ids as a bare `string[]`; empty queries are rejected client-side.
  - `MoxfieldApi#deckList.primer(idOrUrl)` — deck primer markdown, `lastUpdatedAtUtc` and `lastUpdatedByUser`; the deck is resolved first because the endpoint is keyed by the internal deck id, so each call costs two requests.
  - New exported types: `DeckCommentType`, `DeckCommentsType`, `DeckHistoryItemType`, `DeckHistoryType`, `DeckPrimerType`, `DeckCardFilterType`, plus the matching schemas and option types.

- f4e82b8: feat: manage deck folders and move decks in and out
  - `MoxfieldApi#decks.createFolder(name)`, `updateFolder(folderId, name)`, `deleteFolder(folderId)`, `addDeckToFolder(folderId, deckId)` and `removeDeckFromFolder(folderId, deckId)` manage the folders of the library over `/v1/deck-folders` and `/v1/deck-folders/{folderId}/decks/{deckId}`. Every call needs `auth`.

- 059a0a5: feat: add the deck folder list
  - `MoxfieldApi#decks.folders()` — lists the folders of the signed-in account (`GET /v1/deck-folders`) with pagination (`pageNumber`, `pageSize`, `totalPages`, `totalResults`) and a case-insensitive `filter`. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`.
  - Each folder carries its `id`, the full path in `name` (`Commander/Precons`) and the timestamps Moxfield reports (`createdAtUtc`, `lastUpdatedAtUtc`).
  - New exported types: `DeckFolderType`, `DeckFolderListType` and `DeckFoldersOptions`.

- 88bf20a: feat: import decklist text and files
  - `MoxfieldApi#decks.importText(internalId, importText, options)` — imports decklist text into an existing deck (`POST /v3/decks/{internalId}/import`). `internalId` is the internal `decks[].id` from `decks.list()`. The answer is the deck after the import, so no second read is needed. Needs `auth`.
  - `MoxfieldApi#decks.importFile(internalId, file, options)` — imports a decklist file through `POST /v3/decks/{internalId}/import-file` as `multipart/form-data` (the file travels under the `file` field) with the options as query parameters. Needs `auth`.
  - Both accept `pricingProvider`, `replaceAll` (default `false`) and `usePrefPrintings` (default `true`), and throw `UnauthenticatedMoxfieldError` without a session before sending the request.
  - New exported types: `DeckImportOptions` and `DeckImportType`.

- b747174: feat: like and unlike decks
  - `MoxfieldApi#decks.like(publicId)` / `unlike(publicId)` — likes or unlikes a public deck (`POST /v1/decks/all/{publicId}/like` and `/unlike`) and returns `{ likeCount }`.
  - New exported type: `LikeCountType`.

- 1b8e4af: feat: pin, reorder and bookmark decks
  - `MoxfieldApi#decks.pin(internalId)` / `unpin(internalId)` — pins or unpins a deck (`POST`/`DELETE /decks/pins/{id}`).
  - `MoxfieldApi#decks.reorderPins(deckIds)` — rewrites the pinned order (`PUT /decks/pins/order`) with the explicit id list.
  - `MoxfieldApi#decks.bookmark(internalId)` / `unbookmark(internalId)` — bookmarks or unbookmarks a deck (`POST`/`DELETE /v1/deck-bookmarks/{id}`).
  - All reject blank ids and need `auth`.

- d36b7d2: feat: write the deck primer and set its Commander bracket
  - `MoxfieldApi#decks.setPrimer(deck, content)` — writes the primer markdown of one deck (`PUT /v1/decks/{id}/primer`) with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. The content travels verbatim, including an empty string to clear it.
  - `MoxfieldApi#decks.setBracket(deck, options)` — sets the Commander bracket (`userBracket`, 1–5) and/or `ignoreBrackets` through `PUT /v1/decks/{id}/bracket`, with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. At least one option is required.
  - New exported types: `DeckBracketOptions` and `DeckBracketType`.

- e83f929: feat: save deck boards in bulk
  - `MoxfieldApi#decks.saveBoards(deck, options)` — replaces every board of the deck with decklist text (`PUT /v3/decks/{publicId}/bulk-edit`) using the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. The answer is `{ isSuccessful, deck }`.
  - New exported types: `DeckBulkEditResultType`, `DeckSaveBoardsOptions`.

- 35e8816: feat: add `DeckSearchApi` and `CardsNamedApi`
  - `MoxfieldApi#deckSearch.search(options)` — single-page wrapper around the Moxfield decks search endpoint with full Zod-validated options (filter by commander, format, bracket, hub, deck name, author, partner/companion/contained cards, sortable by likes/views/updates/comments/colors/format/bracket, selectable SFW/NSFW endpoint via `sfw` flag).
  - `MoxfieldApi#deckSearch.searchTop(options)` — convenience helper that auto-paginates across multiple search pages to aggregate up to `limit` results.
  - `MoxfieldApi#cardsNamed.findByName(q, count)` and `findFirstByName(q)` — fuzzy card-name lookup.

- 633bc80: feat: update deck settings and visibility
  - `MoxfieldApi#decks.update(deck, options)` — rewrites the deck settings (`PUT /v2/decks/{id}`): name, format, description, visibility, hubs and the remaining fields the settings form sends, with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers.
  - `MoxfieldApi#decks.setVisibility(deck, visibility)` — changes who can see the deck (`PUT /v2/decks/{id}/visibility`).
  - New exported type: `DeckUpdateOptions`.

- fccd3c7: feat: save and reset deck view settings
  - `MoxfieldApi#decks.setViewSettings(deck, options)` / `resetViewSettings(deck)` — saves or clears the deck's default view settings (`PUT`/`DELETE /v2/decks/all/{id}/view-settings`) with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers.
  - `MoxfieldApi#decks.setMyViewSettings(deck, options)` / `resetMyViewSettings(deck)` — saves or clears the signed-in viewer's view settings for a deck (`PUT`/`DELETE /v2/decks/{id}/view-settings`).
  - New exported type: `DeckViewSettingsOptions`.

- f003702: feat: add hubs and commander card lists
  - `MoxfieldApi#hubs.list({ pageNumber, pageSize, filter })` — lists the deck hubs (`GET /v1/hubs`) with pagination metadata. `filter` is a case-insensitive substring match on the hub name (`commander` finds `cEDH`, `Com` finds nine hubs); an empty filter lists everything. There is no single-hub read (`GET /v1/hubs/{id}` answers `405`), so listing is the only hub endpoint; use the name with `deckSearch.search({ hubName })`.
  - `MoxfieldApi#commander.gameChangers()` / `extraTurns()` / `massLandDenial()` — fetch the Commander bracket card lists (`GET /v1/commander/…`). Moxfield answers with `{ cards: { [uniqueCardId]: Card } }`; each helper unwraps the record and returns a plain `CardType[]`.
  - New Zod schemas: `HubItemSchema`, `HubSearchSchema`, `CommanderCardsSchema` (the existing `HubSchema`, a name/description subset, is unchanged and still used by deck lists).

- b96baaf: Allow injecting the base fetch transport with `new MoxfieldApi({ fetcher })`. Every API module now builds its fetcher in the constructor instead of at module scope, so consumers can supply a Cloudflare-compatible transport (for example `node-tls-client` or a curl subprocess) when the library runs outside a browser.
- 4a72c3c: feat: read the organisation around a deck
  - `MoxfieldApi#decks.bookmarks(internalId)` — lists one page of the bookmark lists that contain one deck (`GET /v2/decks/all/{internalId}/bookmarks`). Each list carries its `id`, `name`, `description`, `deckCount`, `visibility`, owner and timestamps.
  - `MoxfieldApi#decks.viewer(publicId)` — reads the signed-in viewer's state for one deck (`GET /v2/decks/all/{publicId}/viewer`): `isOwner`, `isLiked`, `isPinned`, `isBookmarked` plus the `tags`, `preferredPrintings` and `collection` records.
  - `MoxfieldApi#decks.bulkEdit(publicId)` — reads the bulk edit view of one deck (`GET /v2/decks/{publicId}/bulk-edit`): the decklist text of each board plus the printing flags.
  - Every one of them needs `auth`; without a session they throw `UnauthenticatedMoxfieldError`, and an empty identifier throws a `TypeError` before the request.
  - New exported types: `BookmarkType`, `BookmarksType`, `DeckViewerType` and `DeckBulkEditType`.

- 090c8b9: feat: search the personal deck library
  - `MoxfieldApi#decks.searchLiked()` / `searchFollowed()` / `searchPersonal()` / `searchBookmarked()` — the four personal library searches (`GET /v2/decks/liked/search`, `/followed/search`, `/personal/search` and `GET /v1/decks/bookmarked/search`).
  - `searchLiked()`, `searchFollowed()` and `searchBookmarked()` return a normal `DeckSearchType` page, so the items and the pagination metadata are the same `deckSearch.search()` returns; `pageNumber` and `pageSize` are validated like everywhere else.
  - `searchPersonal()` returns a `PersonalDeckSearchType` page: the same deck search item plus the `folder` the deck lives in.
  - New exported types: `PersonalDeckType` and `PersonalDeckSearchType`.
  - Every search needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`.
  - The options are typed as `LibrarySearchOptions`.

- 0d981f5: Add the `moxfield-api login` command. It opens the browser already installed on the machine, lets a person sign in and solve Moxfield's Turnstile challenge, and writes the session to `$XDG_CONFIG_HOME/moxfield-api/auth.json` with mode `600`, ready to pass as `auth`. It needs the optional `playwright-core` peer and never stores or forwards a password.
- e2efc76: feat(mcp): expose authenticated deck card, commander and override tools
  - Card tools: `add_card`, `update_card`, `remove_card`, `move_card`, `set_commanders`, `set_companion`, `unset_companion`.
  - Printing tools: `set_finish`, `set_edition`, `use_cheapest`, `use_cheapest_card`, `use_preferred`.
  - Override tools: `set_*_override`/`unset_*_override` pairs for CMC, mana cost, primary type and color identity, plus `include_color`/`exclude_color`.
  - Results project embedded board cards and cards to compact summaries while keeping brackets and deck handles; destructive `remove_card`/`unset_companion` carry hints.

- 13e354f: feat(mcp): expose authenticated deck lifecycle and configuration tools
  - Deck lifecycle tools: `create_deck`, `clone_deck`, `import_deck_text`, `import_deck_file` (JSON-friendly base64 + filename input), `delete_deck`, `update_deck`, `set_deck_visibility`, `save_deck_boards`.
  - Deck configuration tools: `set_deck_primer`, `set_deck_bracket`, `set_card_tags`, `set_deck_view_settings`, `reset_deck_view_settings`, `set_my_deck_view_settings`, `reset_my_deck_view_settings`.
  - Mutations returning a deck project it to a compact summary (use `get_deck` with `detail: "full"` for the raw deck); `delete_deck` carries a destructive hint.

- 1f7ceeb: feat(mcp): expose authenticated organization and co-author tools
  - Library tools: `pin_deck`, `unpin_deck`, `reorder_pinned_decks`, `bookmark_deck`, `unbookmark_deck`, `create_folder`, `update_folder`, `delete_folder`, `add_deck_to_folder`, `remove_deck_from_folder`.
  - Co-author tools: `list_author_requests`, `request_deck_author`, `accept_author_request`, `reject_author_request`, `remove_deck_author`, `allow_deck_editing`.
  - `list_author_requests` returns compact deck and user summaries with `detail: "full"`/`fields` opt-ins; destructive folder/bookmark/author calls carry hints.

- 95d7a42: feat(mcp): expose authenticated account and library read tools
  - Account tools: `get_account_context`, `logout_account`, `logout_account_everywhere`. Account context summaries omit access/refresh tokens even in full detail mode.
  - Library read tools: `get_deck_bookmarks`, `get_deck_viewer`, `get_deck_bulk_edit`, `search_liked_decks`, `search_followed_decks`, `search_personal_decks`, `search_bookmarked_decks`, `list_folders`, `list_my_decks`.
  - Authenticated tools fail with an actionable error when the MCP server started without an auth file, while public tools continue to work.

- 98a695a: feat(mcp): expose authenticated social, comment and card-tag tools
  - Deck social tools: `like_deck`, `unlike_deck`, `add_deck_comment` (compact comment summary).
  - Comment tools: `edit_comment`, `delete_comment`, `reply_to_comment`, `like_comment`, `unlike_comment`.
  - Card-tag tools: `list_card_tags` (compact card/deck summaries, `detail: "full"`/`fields` opt-ins), `update_card_tag`, `delete_card_tag`, `rename_card_tags`, `delete_all_card_tags`, `delete_global_card_tags`, `delete_deck_card_tags`, `recent_card_tags`, `recent_deck_tags`.
  - Destructive tag/comment tools carry destructive hints.

- baeda1a: feat(mcp): expose public card lookup, detail, price, ruling and search tools
  - Card resolution tools: `get_card_by_id`, `get_card_by_set`, `lookup_card`, `get_card_by_name_fuzzy`, `scan_card`.
  - Card detail tools: `get_card_details`, `get_card_editions`, `get_cheapest_printings`, `get_card_prices`, `get_card_rulings`.
  - Card search tool: `search_cards` with compact card summaries by default and `detail: "full"`/`fields` opt-ins.

- eb561ee: feat(mcp): expose collection import and download tools
  - Tools: `import_deck_to_collection`, `import_profile_to_collection`, `import_file_to_collection` (base64 `contentBase64` + `filename`) and `download_collection`.
  - The tools reuse the shared collection import schemas, require the configured MCP session, and decode base64 uploads through a shared helper also used by the deck import tool.

- 0caea60: feat(mcp): expose collection, wishlist and trade binder read tools
  - Collection tools: `search_collection`, `search_public_collection`.
  - Wishlist tools: `get_wishlist`, `list_preferred_printings`, `get_preferred_printing`.
  - Trade binder tools: `list_trade_binders`, `get_trade_binder`.
  - Collection items, preferred printings and binder pages use compact projections by default with `detail: "full"` or `fields` opt-ins; authenticated tools require the configured MCP session.

- c072ffd: feat(mcp): expose collection write and bulk tools
  - Collection write tools: `add_collection_card`, `update_collection_card`, `remove_collection_card`.
  - Collection bulk tools: `clear_collection`, `bulk_remove_collection`, `bulk_move_collection_to_trade_binder`, `bulk_remove_collection_from_trade_binder`.
  - The tools reuse the shared collection input schemas, keep mutations behind the configured MCP session and mark destructive calls with `destructiveHint`.

- d1c0738: feat(mcp): expose curated list tools
  - Added the 12 MCP tools for curated lists, including `list_curated_decks_by_user`, with shared schemas, projections, auth guards and tests.

- bf3f17c: feat(mcp): expose notification write tools
  - Added `mark_all_notifications_read` and `set_notification_preferences`.
  - `set_notification_preferences` reuses the shared notification preference zod schema and rejects malformed preferences before calling Moxfield.

- d1ed1c9: feat(mcp): expose notification preference tools
  - `get_notification_preferences` reads the signed-in account notification delivery preferences with the shared contract.
  - The tool requires the auth file and converts Moxfield errors into typed tool errors.

- 9392382: feat(mcp): expose profile write tools
  - Added `update_profile`, `set_profile_image`, `delete_profile_image`, `set_profile_banner`, `delete_profile_banner`, `set_date_of_birth`, `set_collection_visibility`, `set_content_preferences`, `set_view_settings` and `set_user_preferences`.
  - Image tools decode base64 uploads with the shared helper, and every tool requires the auth file and validates its input.

- 43e5868: feat(mcp): expose public deck, search and hub tools
  - Tools: `get_deck`, `export_deck`, `get_deck_comments`, `get_comment_replies`, `get_deck_history`, `filter_deck_cards`, `get_deck_primer`, `search_decks`, `search_decks_top` and `list_hubs`.
  - Deck, comment, history and hub results are compact projections by default, with `detail: "full"` and top-level `fields` available on detail/list tools.
  - Deck exports are returned as verbatim text; Moxfield errors become MCP tool errors.

- 96b4e92: feat(mcp): expose public lookup tools
  - User tools: `get_user`, `search_users`, `get_top_users`.
  - Card tools: `find_cards_by_name`, `find_first_card_by_name`; cards are compact summaries by default and `detail: "full"`/`fields` opt into raw data.
  - Commander bracket tools: `list_commander_game_changers`, `list_commander_extra_turns`, `list_commander_mass_land_denial`.
  - Deck utilities: `preview_remote_deck` and `get_deck_edhrec` with compact EDHREC card recommendations.

- b2b6af5: feat(mcp): expose set tools

  Add the public set tools `list_sets`, `list_upcoming_sets` and `get_set`. Set records and the cards of `get_set` return compact projections by default, with `detail: "full"` and top-level `fields` opting into raw data.

- 37c30d8: feat(mcp): add the `moxfield-api-mcp` stdio server binary
  - New optional peer dependencies: `@modelcontextprotocol/server` and `node-tls-client`. The library entrypoints keep zero runtime dependencies.
  - The new `moxfield-api-mcp` binary starts an MCP server over stdio with the package name and version. Tools and transport are wired in follow-up changes.

- 7fd0e36: feat(mcp): expose trade binder write tools
  - Tools: `create_trade_binder`, `update_trade_binder`, `delete_trade_binder` and `search_trade_binder_cards` (an alias of `get_trade_binder` for `tradeBinders.get`).
  - The tools reuse the shared trade binder input schemas, require the configured MCP session, project the binder compactly and mark deletion with `destructiveHint`.

- 8ae2b51: feat(mcp): use `node-tls-client` as the optional MCP transport
  - The `moxfield-api-mcp` binary imports `node-tls-client` dynamically, creates a Chrome-fingerprinted TLS session and passes the resulting `fetch`-shaped transport to `MoxfieldApi`.
  - If the optional peer is missing, the binary fails with the exact install or `npx` command instead of falling back to the Node `fetch` that Cloudflare rejects.
  - The transport supports GET/POST/PUT/PATCH/DELETE and string, form, multipart, Blob and binary bodies, and closes the native session on shutdown.

- c92ae58: feat(mcp): expose user relation write tools
  - Added `follow_user`, `unfollow_user`, `block_user`, `unblock_user`, `mute_user` and `unmute_user`.
  - Each tool requires the auth file, validates its non-empty identifier and returns `ok` on success.

- 4d89a74: feat(mcp): expose user relation read tools
  - Added `list_following_users`, `list_blocked_users`, `list_muted_users`, `list_user_followers`, `list_user_following` and `get_user_dashboard`.
  - Relation lists validate their pagination inputs and authenticated tools require the auth file.

- 0ad2a13: feat(mcp): expose preferred printing write tools
  - Tools: `set_preferred_printing`, `remove_preferred_printing`, `clear_preferred_printings` and `import_preferred_printings_from_collection`.
  - The tools reuse the shared preferred printing input schemas, require the configured MCP session and mark the remove/clear calls with `destructiveHint`.

- bdbd2f6: feat: add the authenticated deck library
  - `MoxfieldApi#decks.list()` — fetches every deck of the signed-in account (`GET /v3/decks`), including private and unlisted decks, in one request. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`.
  - Each deck carries its folder and pin state, and the response exposes `pinnedDeckIds`, which reference the internal `decks[].id` rather than `decks[].publicId`.
  - New exported types: `DeckSummaryType` and `DeckOverviewType`.

- 98b7246: feat(notifications): mark all notifications as read
  - `notifications.markAllRead()` calls `POST /notifications/mark-as-read/all` on `api2.moxfield.com` and resolves with nothing.
  - Requires `auth` and throws `UnauthenticatedMoxfieldError` before sending without a session.

- 1868315: feat(notifications): read notifications and the unread count
  - `notifications.list(options)` calls `GET /notifications` on `api2.moxfield.com` with the shared cursor options and parses the grouped notification payload.
  - `notifications.unreadCount()` calls `GET /notifications/unread-count` and returns `UnreadNotificationCountType`.
  - Both require `auth` and throw `UnauthenticatedMoxfieldError` without a session.

- a6b3510: feat(notifications): write notification delivery preferences
  - `notifications.setPreferences(preferences)` validates the `NotificationPreferenceType[]` payload (on `/strict`) and sends `PUT /v1/notifications/preferences`.
  - Requires `auth` and resolves with nothing.

- 458d9ce: feat(packages): search and list packages with MCP read tools
  - Added `packages.search(view, options)` across SFW, unfiltered, liked, followed, bookmarked and personal views, and `packages.list()`.
  - Added contracts, strict schemas, fixtures, tests and `search_packages`/`list_packages` MCP tools.

- 86c8aab: feat(packages): create, apply and pin packages with MCP write tools
  - Added `packages.create(options)`, `packages.apply(publicId, deckPublicId)`, `packages.pin()`, `packages.unpin()` and `packages.reorderPins()`.
  - Added strict input contracts, tests and the `create_package`, `apply_package`, `pin_package`, `unpin_package` and `reorder_pinned_packages` MCP tools.

- 7ef9497: feat(sets): get a set with its cards

  `sets.get(code)` reads `GET /sets/{code}` and returns the set metadata plus its full cards. A blank code is rejected before sending and the value is encoded once; the strict entrypoint validates both the set and every card against the shared schemas.

- 13c16ea: feat(sets): list every set

  `sets.list()` reads `GET /sets` and returns every set Moxfield knows with its code (`abbreviation`), name, type, card count, flags and release date. The set shape has its output schema (validated by `moxfield-api/strict`), a recorded fixture and a default MSW handler.

- c7a394c: feat(sets): list upcoming sets

  `sets.upcoming()` reads `GET /sets/upcoming` and returns the announced sets with the same `SetType` shape `sets.list()` uses. The endpoint shares the set output schema and has its own recorded fixture, default MSW handler and strict validation test.

- c63d4fe: feat(tournaments): list and read tournaments with MCP tools
  - Added `tournaments.list(options)` and `tournaments.get(id)` with contracts, strict schemas, fixtures and tests.
  - Added `list_tournaments` and `get_tournament` MCP tools with compact projections.

- f8dd58d: feat(trade-binders): create trade binders

  `tradeBinders.create({ name, description, visibility })` posts to `/v1/trade-binders` and returns the new binder. It needs a session, rejects a blank name, has its input contract, fixture, default MSW handler, tests and documentation.

- ee7ef55: feat(trade-binders): update and delete trade binders

  `tradeBinders.update(id, { name, description, visibility })` edits a binder through `/v1/trade-binders/{id}` and returns the updated binder, and `tradeBinders.delete(id, { deleteCards })` deletes it with the optional query flag. Both need a session, reject invalid or empty input, have their input contracts, default MSW handlers, tests and documentation.

- 4cb2b11: feat(trade-binders): read the trade binders

  `tradeBinders.list()` exposes `GET /v1/trade-binders` and `tradeBinders.get(publicId, options)` searches one binder through `GET /v1/trade-binders/{publicId}/search` with the collection filters, returning the binder plus its cards as collection items. Both endpoints get their schemas, fixtures, default MSW handlers and tests.

- 7eb5411: feat(users): block, unblock, mute and unmute users
  - `users.block(username)` and `users.mute(username)` call the block/mute POST endpoints.
  - `users.unblock(id)` and `users.unmute(username)` remove a block by entry id or a mute by name.
  - All four require `auth`, reject blank values before sending and resolve with nothing.

- 3e5349c: feat(users): read blocked and muted users
  - `users.blocked()` and `users.muted()` call `GET /v1/users/blocked` and `GET /v1/users/muted`, returning entries with their timestamp rebuilt as a `Date` and the user summary.
  - Both need `auth` and throw `UnauthenticatedMoxfieldError` before sending a request without a session.

- 4e9dec3: feat(users): follow and unfollow users
  - `users.follow(username)` calls `POST /v1/users/follow/{userName}` and returns the followed `UserSummaryType`.
  - `users.unfollow(username)` calls `POST /v1/users/unfollow/{userName}` and resolves with nothing.
  - Both require `auth`, reject blank names before sending and map failures to typed errors.

- db2dbe5: feat(users): read the follow map of the signed-in account
  - `users.follows()` calls `GET /v1/users/follows` and returns `UserFollowsMapType` (`following` and `followers` maps).
  - Needs `auth` and throws `UnauthenticatedMoxfieldError` before sending a request without a session.

- b3303ff: feat(users): read follower pages and the dashboard feed
  - `users.followers(userName, options)` and `users.following(userName, options)` read public follower/following pages with pagination and no session.
  - `users.dashboard(options)` reads `GET /v2/dashboards/user` with `followingPageSize` and `allPageSize`, returning the typed `UserDashboardType`.

- 18779eb: feat(users): add user lookups
  - `MoxfieldApi#users.findById(userName)` — fetches a public user profile (`GET /v1/users/{userName}`), including badge objects, follower/deck counts and visibility settings.
  - `MoxfieldApi#users.search(filter, { pageNumber, pageSize })` — single-page user search (`GET /v2/users/search-sfw`) with pagination metadata. The filter is validated client-side (at least 3 characters) so Moxfield's `400` is never reached.
  - `MoxfieldApi#users.top()` — fetches the newest, most viewed and most followed users plus the spotlight profile (`GET /v2/users/top`).
  - New Zod schemas: `BadgeSchema`, `UserProfileSchema`, `UserSummarySchema`, `UserSearchSchema`, `UserTopSchema`.

- 69c3859: feat(wishlist): clear preferred printings and import them from the collection

  `wishlist.clearPreferredPrintings()` deletes every preferred printing and `wishlist.importFromCollection({ clearExisting })` derives them from the account's collection through `/preferred-printings/import-from-collection`. Both need a session, have input contracts, default MSW handlers, tests and documentation.

- 66f073f: feat(wishlist): set and remove preferred printings

  `wishlist.setPreferredPrinting(uniqueCardId, { cardId, finish })` puts the preferred printing through `/preferred-printings/{uniqueCardId}` and `wishlist.removePreferredPrinting(uniqueCardId)` deletes it. Both need a session, reject blank ids, have their input contracts, default MSW handlers, tests and documentation.

- aa5bd7e: feat(wishlist): read the wish list and the preferred printings

  `wishlist.get()` exposes `GET /v3/wishlist` (the wish list deck plus the viewer's state), `wishlist.preferredPrintings()` lists `GET /preferred-printings` with pagination and a name filter, and `wishlist.preferredPrinting(uniqueCardId)` reads `GET /preferred-printings/{uniqueCardId}` as a card edition. Each endpoint gets its schema, a fixture, a default MSW handler and tests; the wish list fixture is the recorded `wishList` of the account context.

### Patch Changes

- 2d1ba6c: refactor(schemas): move the output schemas to `src/schemas/output`

  The output Zod schemas, generated types, date keys and parity guard now live in a dedicated schemas domain instead of next to the API classes. The public package surface is unchanged.

- ff019da: refactor(mcp): reuse library input schemas through the `@lib` alias

  The MCP server now imports the library and its shared Zod schemas through the `@lib/*` tsconfig path alias and reuses the library input option schemas, enums, `DeckReference` and pagination definitions. Only MCP-specific argument wrappers and projections remain in `mcp/tools`.

- 85b9f80: fix(schemas): accept live foil price history fields and ambiguous-name error type

  `CardPricePointSchema` now accepts the foil/etched provider fields Moxfield returns in card price history, and `CardQueryErrorSchema` accepts the optional `type` field returned with ambiguous card-name errors. Generated types and parity stay aligned.

- 3c26201: refactor: split the account context into one schema per section
  - `AccountContextType` is now composed of four named types, each with its own schema: `AccountRefreshType`, `AccountFollowsType`, `AccountWishListType` and `AccountListsType`. The startup answer and its types do not change.
  - `refresh.preferences` and `refresh.view_settings` stop being untyped records: the schemas name the flags the deck builder reads, all optional, so a new flag still shows up as a validation failure instead of slipping through.
  - The startup fixture carries every section of the context, with placeholder tokens (`sanitized-access-token`, `sanitized-refresh-token`) and no personal data.

- cf52ae8: docs(account): document the typed account context preferences
  - `AccountContextType` already exposes `refresh.preferences` (`AccountPreferencesType`), `refresh.view_settings` (`AccountViewSettingsType`), `refresh.collectionVisibility` (`VisibilityType`) and `refresh.mature_content_pref`; the documentation and schema tests now state that contract explicitly and reject unknown preference and view-setting flags.

- 67b3c95: fix(account): align the startup context with the current payload
  - `AccountRefreshType` drops `check_promos` (the API no longer sends it) and `refresh.preferences` accepts `isFirstMoxleComplete`.
  - `AccountContextType` gains `commanderBrackets` (`CommanderBracketsType`) and `muted` (`AccountMutedUserType[]`, with `mutedAtUtc` rebuilt as a `Date`).
  - `wishList` gains `viewerInfo` (the same shape as `DeckViewerType`); the wish-list deck moves to `AccountWishListDeckType`, which accepts the omitted colour percentage maps and models the new `tags` map.
  - The startup fixture's `expiration` is now 2099 so the session unit tests no longer depend on the wall clock.

- 02c2a99: fix(fetcher): send a browser-like `User-Agent` by default and throw a `MoxfieldError` (with status, statusText, content-type and a short body snippet) instead of a `SyntaxError` when Moxfield or Cloudflare answers with non-JSON, for example the HTML `403` served to datacenter IPs.
- dab1bd7: test: cover and document the card surface
  - `cards.coverage.test.ts` runs every card method (`search()`, `lookup()`, `named()`, `details()`, `prices()`, `editions()`, `rulings()`, `byId()`, `bySet()`, `cheapestPrintings()` and `scan()`) against its recorded fixture on `moxfield-api/strict`, asserts that no method reaches the network with a blank required value, and that a card fixture with an unknown field fails the schema.
  - The `Cards` section of `DOCUMENTATION.md` is alphabetical like the rest of the reference, and `docs/agents/development.md` records that the card fixtures are recorded from the live API because the surface is read-only.

- 276cd94: Fix the live card reads: `cards.named()` maps Moxfield's `200` `null` and not-found bodies to `NotFoundMoxfieldError`, `cards.search()` maps its `200` `not_found` body to `NotFoundMoxfieldError`, and `CardEditionType` accepts the optional `frame_effects` field.
- 1adc924: refactor: extract API method options into dedicated option files and associate internal helpers with their classes. Public API and runtime behaviour do not change.
- be7c3ec: fix(collection): accept search pages without `totals`

  Moxfield omits the grouped `totals` object on some empty collection search pages (for example a `notes` filter with no matches or an out-of-range page), while keeping the top-level per-rarity totals. `collection.search()` and `collection.searchPublic()` now type `totals` as optional so `moxfield-api/strict` accepts those live pages.

- 6f93dd8: test(collection): cover the collection read surface on strict

  `collection.coverage.test.ts` runs the collection, wish list and trade binder reads against their fixtures on `moxfield-api/strict`, rejects invalid input before sending, and keeps the authenticated reads behind `UnauthenticatedMoxfieldError`. `docs/agents/development.md` records the coverage and the synthetic fixtures.

- 6600d73: test(collection): cover the collection write surface on strict

  `collection.write.coverage.test.ts` runs the collection add, update, remove, clear and bulk operations against the fixture on `moxfield-api/strict`, rejects invalid input before sending and keeps the authenticated calls behind `UnauthenticatedMoxfieldError`. `docs/agents/development.md` records the coverage and the synthetic mutation fixture.

- acc65bc: Align the companion response and the lifecycle integration coverage with the live API: `decks.setCompanion()` returns the card on the `companions` board, and the authenticated integration suite creates, exercises and removes a private test deck, folder and its own tags.
- d767230: test: cover the co-author surface on the strict entrypoint
  - `decks.authors.test.ts` drives every co-author call through `StrictMoxfieldApi` and checks each route.
  - `docs/agents/development.md` records the co-author coverage and which calls answer with a body.

- 13c9780: test: cover the deck card surface on the strict entrypoint
  - `decks.api.test.ts` runs every card method (`addCard()`, `updateCard()`, `removeCard()`, `moveCard()`, `setCommanders()`, `setCompanion()`/`unsetCompanion()`, the finish, edition and printing methods, the eight override toggles, the colour calls and `edhrec()`) against the fixtures on `moxfield-api/strict`, so a fixture that stops matching its schema fails before a live mutation would touch an account.
  - `docs/agents/development.md` records which card fixtures are recorded and which are derived, and why the mutations stay out of the opt-in integration suite.

- ba39aae: Align the card mutation answers and payloads with the live API: `addCard()` accepts an array of card tags, `updateCard()` takes the live `quantity`, `finish` and `printingData` fields and returns `DeckCardUpdateResultType`, `setFinish()` returns `DeckCardFinishResultType`, `setEdition()` returns `DeckCardEditionResultType`, and `moveCard()` reads the new `destinationQuantity`, `newMainCardId`, `companionIsMissing` and `userBracket` fields.
- 82e0305: test: cover the social deck surface on the strict entrypoint
  - `decks.social.test.ts` drives deck likes, comments, replies and comment reactions through `StrictMoxfieldApi` and checks each route.
  - `docs/agents/development.md` records the social coverage and which calls answer with a body.

- a68ad74: Align the create and import answers with the live API: `decks.create()` omits `deck` when no text was imported, and `importText()` / `importFile()` also return `boardSummary`, `errors`, `publicId` and `totalImportedCount`.
- 4ff9240: test: cover deck creation on the strict entrypoint
  - The unit suite now runs the whole creation surface (`decks.create()`, `clone()`, `remotePreview()`, `importText()` and `importFile()`) against the recorded fixtures on `moxfield-api/strict`.
  - The creation fixtures are recorded or derived from the deck editor's own requests, and the mutations stay out of the live integration suite on purpose: the opt-in suite runs against a real account and creating decks there would write data.

- 3e87f9b: test: cover deck deletion on the strict entrypoint
  - `decks.delete.test.ts` drives `decks.delete()` through `StrictMoxfieldApi` and checks the empty contract and the blank-id guardrails.
  - `docs/agents/development.md` records that the call answers without a body and that restore is moderator-only.

- a4e82e6: test: cover the deck editing surface on the strict entrypoint
  - `decks.edit.test.ts` drives `decks.update()`, `setVisibility()`, `saveBoards()` and the four view-settings calls through `StrictMoxfieldApi` against their fixtures.
  - `docs/agents/development.md` records that the view-settings calls answer without a body and that the bulk-edit result is a derived fixture.

- ad03899: Align the deck editing answers with the live API: `decks.update()` returns `DeckUpdateResultType` (`exportId`, `bracket`, `autoBracket`, `ignoreBrackets`, `mediaLinks`), `decks.setVisibility()` returns no body, `decks.saveBoards()` also returns `boardSummary`, per-board `errors` and `bulkEdit`, and `decks.setBracket()` includes `userBracket`.
- f44daf5: test: cover the deck organization surface on the strict entrypoint
  - `decks.organize.test.ts` drives the folder, pin and bookmark mutations through `StrictMoxfieldApi` and checks each route.
  - `docs/agents/development.md` records the organization coverage and which calls answer with a body.

- ced24f9: Make `deckSearch` `q` filter by deck name (mapped to `deckName`) and add the missing `filter`, `board`, `commanderSignatureSpellCardId`, `partnerSignatureSpellCardId`, `includePinned`, and `showIllegal` search options.
- 86ddd8a: test: cover the deck primer, bracket and tag surface on the strict entrypoint
  - `decks.tags.test.ts` drives `decks.setPrimer()`, `decks.setBracket()`, `decks.setCardTags()` and every `tags` method through `StrictMoxfieldApi` against their fixtures, so a drift in the derived shapes fails before a live mutation would touch an account.
  - `docs/agents/development.md` records that the bracket answer and the card-tag pages are derived fixtures, and which calls answer without a body.

- 1a192c5: Accept deck version `0` on deck mutations: a newly created deck starts at version `0`, so the previous positive-integer guard rejected valid handles.
- b35fbc5: Send a filename with `decks.importFile()`: Moxfield rejects a multipart part with an empty filename, so a bare `Blob` now uses `deck.txt` and a `File` keeps its name.
- 480c50f: test: cover the deck library on the strict entrypoint
  - The unit suite now runs the whole library surface (`decks.list()`, the folders, the bookmark lists, the viewer state, the bulk edit text and the four personal searches) against the recorded fixtures on `moxfield-api/strict`.
  - The authenticated integration suite (opt-in with `MOXFIELD_AUTH_FILE`) exercises the same reads against the live API, so a payload that drifts from its schema fails there first.
  - The API reference moved from `README.md` to `DOCUMENTATION.md`, leaving the README focused on installation, a quick start and contributing. Every endpoint now follows one format: signature, description, explicit **Endpoint**, options table where it takes options, and a runnable example.

- 15c38a1: Send `{ userId }` in the body of `account.logout()` and `account.logoutEverywhere()`, matching the web client.
- b69f880: test(account): cover profile preferences and the account context on strict
  - Added strict coverage for the notification preferences fixture and the typed `AccountContextType` preference sections (`preferences`, `view_settings`, `collectionVisibility`, `mature_content_pref`).
  - Documented that `GET /v1/users/details/{userName}` is moderator-only, so `account.details()` stays out of the public surface.

- 2e2f30f: test(account): cover profile writes on strict
  - Added strict coverage for profile, image/banner, birth date, collection visibility, content/view settings and user preferences writes.
  - Verified multipart boundaries, exact payload keys, input validation and the auth requirement.

- a28d65b: refactor: export every API option type, including `MoxfieldApiOptions`, `DeckReference` and the `Deck*Options` types, from both `moxfield-api` and `moxfield-api/strict`.
- b96baaf: fix(schema): model the fields Moxfield added to deck responses — `boards.*.cards.*.usePrimaryTypeOverride`, `hasPrimer` and the `cheapestPrintings` record — so the strict integration suite keeps detecting real contract drift
- e562362: test(sets): cover the set surface on strict

  `sets.coverage.test.ts` runs `sets.list()`, `sets.upcoming()` and `sets.get()` on `moxfield-api/strict` against their recorded fixtures, rejects a blank code before sending and checks the set schemas against missing, unknown and invalid fields. `docs/agents/development.md` records the coverage and fixtures.

- f5dce70: Align the card tag and comment payloads with the live API: `tags.list()` accepts the full deck summary and `deckId` of a deck tag, `tags.rename()` returns `CardTagRenameResultType`, and comment authors may omit `displayName`.
- 1754eef: refactor: centralise the test harness and harden the covered edge cases
  - The test utilities now live under `test/` only (fixtures, the single MSW handler
    registry, the preload and shared helpers/API factories) and are imported through
    the `@test/*` path alias. Contract tests call the public `MoxfieldApi` and
    `StrictMoxfieldApi` entrypoints instead of constructing internal API classes.
  - The duplicated strict "surface" tests with hand-written fetchers were folded into
    the contract tests and `src/schema/fixtures.test.ts`.
  - Live tests moved to `e2e/` (`public.e2e.ts` and `authenticated.e2e.ts`), with
    `test:e2e`, `test:e2e:public` and `test:e2e:authenticated` scripts.
  - Added the missing `cardsNamed` contract tests and fixture, strict export coverage,
    reader tests and `RetryFetcher` edge cases. The JSON reader now preserves existing
    `Date` values during `parse`, and `RetryFetcher` honours an explicit `Retry-After`
    of `0`, falls back to the configured backoff for a missing/malformed header, and
    no longer waits after the final attempt.

- b9f4fb3: fix(schema): tolerate removed `prices.lastUpdatedAtUtc` and `deckSearch` `matchedCards`/`matchTypes`; `PricesType.lastUpdatedAtUtc` widens from `Date` to `Date | null | undefined`
- d75f90b: fix(trade-binders): validate options passed to get()

  `tradeBinders.get()` now rejects a non-object options value with a `TypeError` before building the query, next to the existing blank-id and strict-schema validation. The get endpoint itself was already exposed; this closes its validation gap with tests.

- 4616ecf: test(users): cover relation writes on strict
  - Added strict coverage for follow, unfollow, block, unblock, mute and unmute with their method/URL and empty answers.
  - Verified authenticated mutations fail before sending without a session and reject blank parameters.

- efc413a: test(users): cover the relation reads on strict
  - Added strict coverage for `follows`, `blocked`, `muted`, `followers`, `following` and `dashboard` against the recorded fixtures.
  - Verified authenticated relation reads fail before sending without a session and invalid pagination/page sizes are rejected.

- f370d35: test(wishlist): cover the preferred printing write surface on strict

  `wishlist.write.coverage.test.ts` runs the preferred printing set, remove, clear and import methods on `moxfield-api/strict`, rejects invalid input before sending and keeps the authenticated calls behind `UnauthenticatedMoxfieldError`. `docs/agents/development.md` records the coverage and inferred empty mutation answers.

## 2.1.0

### Minor Changes

- c429164: Include `providerPrices` in card schema

## 2.0.0

### Major Changes

- 8adb804: Migrate to tsdown and drop CJS compatibility

## 1.0.3

### Patch Changes

- 06c1f50: Add `tix_fb` to prices schema to match current API payloads in test mode.
- 69adf35: Add Tiny Leaders Reborn (TLR) to list of legalities
- 9d8e01a: Add `isTemporary` to card schema to match current API payloads in test mode.
- 97be29c: Relax enum-like schema validation outside test mode so API additions do not break runtime parsing.
- fbb9067: Use `partialRecord` for boards schema so optional board groups like `partners` do not fail strict test validation.
- 740a3cc: Add `competitivebrawl` to legalities schema for strict test validation.

## 1.0.2

### Patch Changes

- ce62732: Add `eternal` type to set-type schema for enhanced categorization

## 1.0.1

### Patch Changes

- 7494989: Fix types

## 1.0.0

### Major Changes

- d0b275a: fix(deps): update dependency zod to v4
- 0fb730f: Makes `strict()` only applies in tests

### Patch Changes

- 73d72b8: Add bookmarkCount field to deck list schema

## 0.0.12

### Patch Changes

- 3b41f99: Add colorIdentityOverride field to board card schema

## 0.0.11

### Patch Changes

- Add promos field to author schema

## 0.0.10

### Patch Changes

- ae48140: Add isCompanion field to board card schema
- 047cc3d: Add manapool_url field to card schema

## 0.0.9

### Patch Changes

- c06d9fa: Add allRaritiesMask field to card schema
- 43af651: Add new fields for market prices in prices schema
- 1f34a57: Add cmcOverride and manaCostOverride fields to board card schema

## 0.0.8

### Patch Changes

- 50831cc: Add profileImageUrl field to author schema
- a230482: Add PrintCardSchema and integrate it into BoardCardSchema
- d0a90a5: Expand PricesSchema with additional fields and enforce strict mode
- b434aa0: Enforce strict mode on various schema definitions

## 0.0.7

### Patch Changes

- 23a3ea6: Add `isCovered` field to card schema

## 0.0.6

### Patch Changes

- 6ee15f8: Replace FormatSchema with string in deck list schema

## 0.0.5

### Patch Changes

- dc057f5: Add glossy finish option to FinishSchema
- a2e0581: Add meld_parts field to card schema
- ebfaff0: Make frame field nullable in card schema
- 3bc5322: Add isMatureMod field to deck list schema
- 5f316e7: Make artist field nullable in card schema
- 215005b: Add new format options to format schema

## 0.0.4

### Patch Changes

- f2c39a7: Add isMature and isMatureAuto fields to deck list schema
- 84bff15: Add attraction_lights field to card schema
- c2ae5d3: Add archon format to FormatSchema

## 0.0.3

### Patch Changes

- Allow main card to be null in deck list schema

## 0.0.2

### Patch Changes

- Export errors

## 0.0.1

### Patch Changes

- Initial release
