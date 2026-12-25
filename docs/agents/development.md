# Development and testing

Use the smallest command that validates the changed behavior.

## Commands

| Task                       | Command                                            |
|----------------------------|----------------------------------------------------|
| Install dependencies       | `bun install`                                      |
| Run unit/contract tests    | `bun run test`                                     |
| Run unit/contract coverage | `bun run test:coverage`                            |
| Run public e2e smoke tests | `bun run test:e2e:public`                          |
| Run authenticated e2e      | `bun run test:e2e:authenticated`                   |
| Run all e2e tests          | `bun run test:e2e`                                 |
| Run the complete suite     | `bun run test:all`                                 |
| Test the fetcher           | `bun test ./src/fetcher`                           |
| Lint                       | `bun run lint`                                     |
| Fix lint issues            | `bun run lint:fix`                                 |
| Regenerate schema types    | `bun run types:generate`                           |
| Check generated types      | `bun run types:check`                              |
| Build                      | `bun run build`                                    |

## Generated types

`src/schemas/{input,output}/**/*.types.ts`, `src/schemas/types.ts`,
`src/schemas/output/date-keys.ts` and `src/schemas/parity.ts` are generated from
the zod schemas. Never edit them by hand: change the schema, run
`bun run types:generate`, and commit the result. CI runs `types:check`, which
regenerates in place and fails on any difference.

## Curated lists coverage

The curated list reads and lifecycle run against MSW fixtures in
`src/api/curated-decks/`, and the authenticated lifecycle in
`e2e/authenticated.e2e.ts` creates a temporary curated list, checks own/by-user
reads, updates it, adds/removes a deck, reads the viewer and deletes it. The
moderation endpoint `/v1/curated-decks/{id}/moderate` is out of scope.

## MCP parity guard

`mcp/tools/parity.test.ts` walks the public methods of every API class, invokes every registered MCP tool against a proxy API with schema-generated inputs, and fails if a public method has no tool or a tool calls a method that no longer exists. The explicit `EXCLUSIONS` set documents any intentional exceptions.

## Test layout

- **Unit and contract tests** live next to the source in `src/` (`*.test.ts`) and run in CI with
  `bun run test`. They exercise the public entrypoints (`MoxfieldApi` and
  `StrictMoxfieldApi`), except the focused unit tests for internals such as
  `MoxfieldSession`, `MoxfieldFetcher`, `RetryFetcher`, the readers and the MCP
  server/auth/transport helpers.
- **`test/` holds only test utilities**: recorded payloads (`test/fixtures/*.json` and its data
  barrel `test/fixtures/index.ts`), the single MSW endpoint registry (`test/handlers.ts`),
  the preload (`test/setup.ts`) and shared test helpers/API factories (`test/support.ts`).
  Import them through the `@test/*` path alias configured in `tsconfig.json`.
- `bunfig.toml` preloads `test/setup.ts`, which enables the MSW network before any test file
  is evaluated. That means the API modules capture the intercepted `fetch` at import time,
  so test files use plain static imports and only call `network.use()` for error or edge
  responses. `defaultHandlers` has one happy-path handler per endpoint, answers from its
  fixture and appends the incoming `Request` to the shared `requests` log. A test that only
  asserts what the library sends needs no handler of its own.
- **End-to-end tests** live in `e2e/` and exercise the public entry against the real Moxfield
  API. They are opt-in because the API can be blocked by Cloudflare from CI runners. The
  `test:e2e*` scripts set `MOXFIELD_E2E=1` so the preload skips MSW. `e2e/public.e2e.ts`
  covers the anonymous endpoints and strict validation; `e2e/authenticated.e2e.ts` needs
  `MOXFIELD_AUTH_FILE` (the JSON session captured manually from browser DevTools; see
  `DOCUMENTATION.md`) and runs the authenticated library and Phase 1 lifecycle cases. The test creates and cleans up a private deck, a
  folder and its own tags, and writes the rotated refresh token back, so point it at a copy
  if you do not want the original rotated. The suite keeps the conditional schema strictness
  on purpose: a failure there means Moxfield added or removed a field and the schema needs
  updating. `bun run test:all` runs the deterministic suite and then the e2e suite.
- `e2e/fetcher/index.ts` is the live transport: it uses `node-tls-client` when that package is
  installed and falls back to the system curl otherwise (`MOXFIELD_FETCHER=curl` forces curl).
  Install it locally with `bun add -d node-tls-client` when curl cannot pass Cloudflare.
- The e2e suite needs the system `curl`; without it the suite fails with a spawn error.
  Cloudflare may still block a given network regardless of transport: a typed `MoxfieldError`
  with status `403` means the network is blocked, not that the API contract changed.

## Creation endpoints

The creation methods (`decks.create()`, `decks.clone()`, `decks.importText()`, `decks.importFile()` and `decks.remotePreview()`) are exercised by the contract suite against their fixtures (`decks.api.test.ts`) and by the authenticated lifecycle in `e2e/authenticated.e2e.ts`, which creates its test decks and removes them again. `create()` omits `deck` when no text was imported; `importText()` and `importFile()` return the summary fields and the updated deck; `clone()` returns the new deck's `id` and `publicId`.

## Deck card coverage

The whole card surface (`addCard()`, `updateCard()`, `removeCard()`,
`moveCard()`, `setCommanders()`, the companion pair, the finish, edition and
printing methods, the overrides and `edhrec()`) runs against its fixtures in
`decks.api.test.ts` and `src/schemas/output/fixtures.test.ts`, and against the live
account in the authenticated lifecycle of `e2e/authenticated.e2e.ts`. The
authenticated suite creates a test deck, exercises the card mutations and
deletes it again.

The fixtures follow the live payloads: `addCard()` returns the board card with
an array of tags; `updateCard()` takes `quantity`, `finish` and `printingData`
and returns the card metadata plus `autoBracket`; `setFinish()` returns the
`cardId` and flags; `setEdition()` returns the new card and flags;
`moveCard()` includes `destinationQuantity`, `newMainCardId`,
`companionIsMissing` and `userBracket`; `setCompanion()` places the card on the
`companions` board. Card path ids are printing ids; `includeColor()` /
`excludeColor()` take the `uniqueCardId`.

## Deck editing coverage

The deck editing surface (`decks.update()`, `decks.setVisibility()`,
`decks.saveBoards()`, `decks.setViewSettings()`, `decks.resetViewSettings()`,
`decks.setMyViewSettings()` and `decks.resetMyViewSettings()`) runs against its
fixtures in `decks.edit.test.ts` and `src/schemas/output/fixtures.test.ts` and live in
the authenticated lifecycle. The view-settings calls and `setVisibility()` answer
without a body; `update()` returns `DeckUpdateResultType` (`exportId`, `bracket`,
`autoBracket`, `ignoreBrackets`, `mediaLinks`); `saveBoards()` returns
`boardSummary`, per-board `errors`, the updated `deck` and `bulkEdit`.
View-settings values must be Moxfield enums (`collectionStyle: 'arena'`,
`foilMode: 'animated'`, `groupBy: 'type'`, `sortBy: 'name'`, `viewMode: 'table'`).

## Deck settings and tag coverage

The primer, bracket and card-tag surface (`decks.setPrimer()`,
`decks.setBracket()`, `decks.setCardTags()` and the `tags` class: `list()`,
`update()`, `delete()`, `rename()`, `deleteAll()`, `deleteGlobal()`,
`deleteDeck()`, `recentCardTags()` and `recentDeckTags()`) runs against its
fixtures in `decks.tags.test.ts`, `card-tags.api.test.ts` and
`src/schemas/output/fixtures.test.ts`, and the non-destructive parts live in the
authenticated lifecycle. `setBracket()` returns `autoBracket`, `bracket`,
`userBracket` and `ignoreBrackets`; the tag list carries the deck summary and
`deckId` of a deck tag; `rename()` returns the renamed/removed counts
(`CardTagRenameResultType`); `PUT /v1/decks/{id}/primer`, the single-tag update
and the delete calls answer without a body. The authenticated lifecycle only
deletes its own tags; the global wipe calls stay in the unit suite because they
would remove a real account's tags.

## Deck delete coverage

`decks.delete()` runs against the empty contract in `decks.delete.test.ts`, not
by the e2e suite: deleting a deck writes to the signed-in account. The call
answers without a body and rejects blank ids before sending. Restoring deleted
decks is not exposed: `DELETE /decks/deleted/{id}` answers `401` to a normal
session and the web app stores its result under `modDeletedDecks`, so it is a
moderator-only endpoint.

## Deck organization coverage

The folder, pin and bookmark mutations (`decks.createFolder()`,
`decks.updateFolder()`, `decks.deleteFolder()`, `decks.addDeckToFolder()`,
`decks.removeDeckFromFolder()` and `decks.pin()`, `unpin()`, `reorderPins()`,
`bookmark()`, `unbookmark()`) run against their fixtures in
`decks.folders.test.ts` and `decks.organize.test.ts`, and live in the
authenticated lifecycle (which cleans up its folder and deck). Folder names only
accept letters, numbers, spaces and hyphens. Folder create and update answer
with a folder; the other calls answer without a body.

## Co-author coverage

The co-author surface (`decks.authorRequests()`, `requestAuthor()`,
`acceptAuthorRequest()`, `rejectAuthorRequest()`, `removeAuthor()` and
`allowEditing()`) runs against its fixtures in `decks.authors.test.ts`. The
authenticated lifecycle covers `authorRequests()` and `allowEditing()` live; the
request, accept, reject and remove mutations need a second account, so only
their request shape is verified against the web client (requesting the owner
answers `400` and removing the owner `404`). The mutations answer without a body
except `requestAuthor()`, which returns the invited author.

## Social deck coverage

The deck social surface (`decks.like()`, `decks.unlike()`,
`decks.addComment()`, `comments.edit()`, `comments.delete()`,
`comments.reply()`, `comments.like()` and `comments.unlike()`) runs against its
fixtures in `decks.likes.test.ts`, `decks.social.test.ts` and
`comments.api.test.ts`, and live in the authenticated lifecycle (which removes
its replies and comments again). The like and reaction calls answer with
`{ likeCount }`; the edit and delete calls answer without a body. Comment
authors may omit `displayName`.

## Collection read coverage

The collection read surface (`collection.search()` and
`collection.searchPublic()`) runs against its fixtures in
`collection.api.test.ts`. The fixtures follow the live payloads recorded with a
real session: items carry `isFoil`, `isPrefPrinting` and `rarity`, pages carry
`totals`, `areTotalsPartial`, `isEmpty` and `totalPrices`, and the optional
`hasMore`/`searchSessionId` fields appear on query searches. `deck` and
`tradeBinder` of an item are passed through untyped on purpose, because
Moxfield sends its own summary object there.

The wish list (`wishlist.get()`) answers the same pair `startup/authenticated`
carries as `wishList`, so its fixture is the recorded `test/fixtures/wishlist.json`
extracted from `account-context.json` and it is validated with the account
schema. The preferred printing fixtures follow the live entry shape:
`uniqueCardId`, `cardId`, `finish`, `createdAtUtc`, `lastUpdatedAtUtc` and the
full `card`.

The trade binder read (`tradeBinders.list()` and `tradeBinders.get()`) also
follows the live payload: binders carry `createdAtUtc`, `lastUpdatedAtUtc` and
`isPinned`, and the search page carries the same totals as the collection page
(plus optional totals on empty pages).

`collection.coverage.test.ts` runs every collection, wish list and trade binder
read (`collection.search()`, `collection.searchPublic()`,
`wishlist.get()`, `wishlist.preferredPrintings()`,
`wishlist.preferredPrinting()`, `tradeBinders.list()` and `tradeBinders.get()`)
on `moxfield-api/strict` against its fixture, checks that blank ids, invalid
pages and unknown options stop before the request, and that the authenticated
reads fail with `UnauthenticatedMoxfieldError` without a session.

## Collection write coverage

The collection write surface (`collection.add()`, `collection.update()`,
`collection.remove()`, `collection.clear()`, `collection.bulkRemove()`,
`collection.bulkMoveToTradeBinder()` and `collection.bulkRemoveFromTradeBinder()`)
runs against its fixture in `collection.write.test.ts` and
`collection.write.coverage.test.ts`. `add()` requires `cardLanguageId` and
`update()` requires `cardId`, `cardLanguageId` and `quantity`, matching the live
API. The writes reject invalid ids, missing required fields, empty bulk lists
and out-of-range quantities before sending, and the authenticated calls throw
`UnauthenticatedMoxfieldError` without a session.

## Collection import coverage

`collection.importDeck()` takes the deck's `publicId` and sends
`publicDeckId`; `collection.importFile()` sends its options as Moxfield's
`default*` query names and accepts the formats in `CollectionImportFormat`; and
`collection.importProfile()` posts a JSON body whose `format` defaults to
`tappedOut` because Moxfield only supports TappedOut profiles for that endpoint.
`collection.download()` first requests a download token from
`/v1/account/token/download` and then calls the legacy `api.moxfield.com` host
with `access_token`.

## Preferred printing write coverage

The preferred printing write surface (`wishlist.setPreferredPrinting()`,
`wishlist.removePreferredPrinting()`, `wishlist.clearPreferredPrintings()` and
`wishlist.importFromCollection()`) runs against its handlers in
`wishlist.write.test.ts` and `wishlist.write.coverage.test.ts`. The writes
reject blank ids, invalid finishes and unknown options before sending, and the
authenticated calls throw `UnauthenticatedMoxfieldError` without a session.

## Card coverage

The whole card surface (`search()`, `lookup()`, `named()`, `details()`,
`prices()`, `editions()`, `rulings()`, `byId()`, `bySet()`, `cheapestPrintings()`
and `scan()`) is read-only and needs no session, so its fixtures are **recorded
from the live API** and replayed anonymously: `cards.coverage.test.ts` runs every
method against them on `moxfield-api/strict`, next to the per-method tests each
delivery adds. A `/strict` failure on a card fixture therefore means Moxfield
changed the payload; re-record the endpoint and diff it against the committed
fixture before touching the schema.

`cards.search()` pages with `page` and answers a fixed page of cards, so the
recorded page is small and stable (`q=sol ring`, three cards). The card search is
also the endpoint with the widest payload: each card carries the full
`CardSchema`, so a drift there reaches every method at once.

## Set coverage

The set surface (`sets.list()`, `sets.upcoming()` and `sets.get()`) is public and
recorded from the live API, so `sets.coverage.test.ts` runs every read on
`moxfield-api/strict` against its fixture and checks that a blank code stops
before the request. The fixtures are trimmed recorded payloads: `sets.json`
keeps six representative sets, `sets-upcoming.json` is the complete upcoming
list and `set-lea.json` keeps the recorded `lea` set with three of its cards,
which still exercise the full `CardSchema`. A `/strict` failure on a set fixture
therefore means Moxfield changed the payload; re-record the endpoint and diff it
against the committed fixture before touching the schema.

## Before committing

Run `bun run lint:fix`. Pre-push hooks run `bun run test`, `bun run lint:fix`, and `bun run typecheck`.

## User relations coverage

The relation reads (`users.follows()`, `blocked()`, `muted()`, `followers()`, `following()` and `dashboard()`) run against their fixtures on `moxfield-api/strict` in `users.relations.coverage.test.ts`: authenticated reads throw `UnauthenticatedMoxfieldError` without a session and invalid pagination stops before any request.

## User relation write coverage

The relation mutations (`users.follow()`, `unfollow()`, `block()`, `unblock()`, `mute()` and `unmute()`) run on `moxfield-api/strict` in `users.relation-writes.coverage.test.ts`: they assert method, URL, empty answers, the authenticated error without a session and blank-id rejection before any request.

## Profile write coverage

The profile write surface (`account.updateProfile()`, image/banner upload and deletion, birth date, collection visibility, content preferences, view settings and user preferences) runs on `moxfield-api/strict` in `account.profile.coverage.test.ts`, covering the JSON profile body, multipart image boundaries, exact preference bodies, input rejection and the session requirement.
