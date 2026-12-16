# Development and testing

Use the smallest command that validates the changed behavior.

## Commands

| Task                    | Command                                            |
|-------------------------|----------------------------------------------------|
| Install dependencies    | `bun install`                                      |
| Run unit tests          | `bun run test`                                     |
| Run integration tests   | `bun run test:integration`                         |
| Run the complete suite  | `bun run test:all`                                 |
| Test the API surface    | `bun test ./test/moxfield-api.integration.ts`             |
| Test the fetcher        | `bun test ./src/fetcher`                           |
| Lint                    | `bun run lint`                                     |
| Fix lint issues         | `bun run lint:fix`                                 |
| Regenerate schema types | `bun run types:generate`                           |
| Check generated types   | `bun run types:check`                              |
| Build                   | `bun run build`                                    |
| Run the login helper    | `bun run login`                                    |

## Generated types

`src/schema/*/*.types.ts`, `src/schema/types.ts`, `src/schema/date-keys.ts` and
`src/schema/parity.ts` are generated from the zod schemas. Never edit them by
hand: change the schema, run `bun run types:generate`, and commit the result.
CI runs `types:check`, which regenerates in place and fails on any difference.

## Test layout

- Unit tests live next to the source in `src/` and run in CI with `bun run test`.
- `bunfig.toml` preloads `test/setup.ts`, which enables the MSW network before any test file is evaluated. That means the API modules capture the intercepted `fetch` at import time, so test files use plain static imports and only call `network.use()` for error or edge responses.
- `test/fixtures/` holds every recorded payload plus `defaultHandlers`: one happy-path handler per endpoint that answers from the fixture and appends the incoming `Request` to the shared `requests` log. A test that only asserts what the library sends needs no handler of its own.
- API-facing tests live in `test/` and exercise the public entry against the real Moxfield API. They are opt-in because the API can be blocked by Cloudflare from CI runners; run them with `bun run test:integration`, which sets `MOXFIELD_INTEGRATION=1` so the preload skips MSW. The suite injects `test/fetcher/index.ts`: it uses `node-tls-client` when that package is installed and falls back to the system curl otherwise (`MOXFIELD_FETCHER=curl` forces curl). Install it locally with `bun add -d node-tls-client` when curl cannot pass Cloudflare. Set `MOXFIELD_AUTH_FILE` to the JSON written by `moxfield-api login` to run the authenticated library and Phase 1 lifecycle cases; the test creates and cleans up a private deck, a folder and its own tags, and writes the rotated refresh token back, so point it at a copy if you do not want the original rotated. The suite keeps the conditional schema strictness on purpose: a failure there means Moxfield added or removed a field and the schema needs updating. `bun run test:all` runs the unit suite and then the integration suite.

`test:integration` needs the system `curl`; without it the suite fails with a spawn error. Cloudflare may still block a given network regardless of transport: a typed `MoxfieldError` with status `403` means the network is blocked, not that the API contract changed.

## Creation endpoints

The creation methods (`decks.create()`, `decks.clone()`, `decks.importText()`, `decks.importFile()` and `decks.remotePreview()`) are exercised by the unit suite on `moxfield-api/strict` against their fixtures (`decks.creation.test.ts`) and by the authenticated lifecycle in `test/moxfield-api.integration.ts`, which creates its test decks and removes them again. `create()` omits `deck` when no text was imported; `importText()` and `importFile()` return the summary fields and the updated deck; `clone()` returns the new deck's `id` and `publicId`.

## Deck card coverage

The whole card surface (`addCard()`, `updateCard()`, `removeCard()`,
`moveCard()`, `setCommanders()`, the companion pair, the finish, edition and
printing methods, the overrides and `edhrec()`) runs on `moxfield-api/strict`
against its fixtures in `decks.cards.test.ts` and against the live account in
the authenticated lifecycle of `test/moxfield-api.integration.ts`. The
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
`decks.setMyViewSettings()` and `decks.resetMyViewSettings()`) runs on
`moxfield-api/strict` against its fixtures in `decks.edit.test.ts` and
`decks.edit.surface.test.ts` and live in the authenticated lifecycle. The
view-settings calls and `setVisibility()` answer without a body; `update()`
returns `DeckUpdateResultType` (`exportId`, `bracket`, `autoBracket`,
`ignoreBrackets`, `mediaLinks`); `saveBoards()` returns `boardSummary`,
per-board `errors`, the updated `deck` and `bulkEdit`. View-settings values
must be Moxfield enums (`collectionStyle: 'arena'`, `foilMode: 'animated'`,
`groupBy: 'type'`, `sortBy: 'name'`, `viewMode: 'table'`).

## Deck settings and tag coverage

The primer, bracket and card-tag surface (`decks.setPrimer()`,
`decks.setBracket()`, `decks.setCardTags()` and the `tags` class: `list()`,
`update()`, `delete()`, `rename()`, `deleteAll()`, `deleteGlobal()`,
`deleteDeck()`, `recentCardTags()` and `recentDeckTags()`) runs on
`moxfield-api/strict` against its fixtures in `decks.tags.test.ts`,
`decks.tags.surface.test.ts` and `card-tags.api.test.ts`, and the
non-destructive parts live in the authenticated lifecycle. `setBracket()`
returns `autoBracket`, `bracket`, `userBracket` and `ignoreBrackets`; the tag
list carries the deck summary and `deckId` of a deck tag; `rename()` returns the
renamed/removed counts (`CardTagRenameResultType`); `PUT /v1/decks/{id}/primer`,
the single-tag update and the delete calls answer without a body. The
authenticated lifecycle only deletes its own tags; the global wipe calls stay in
the unit suite because they would remove a real account's tags.

## Deck delete coverage

`decks.delete()` runs on `moxfield-api/strict` against the empty contract in
`decks.delete.test.ts` and `decks.delete.surface.test.ts`, not by
`test:integration`: deleting a deck writes to the signed-in account. The call
answers without a body and rejects blank ids before sending. Restoring deleted
decks is not exposed: `DELETE /decks/deleted/{id}` answers `401` to a normal
session and the web app stores its result under `modDeletedDecks`, so it is a
moderator-only endpoint.

## Deck organization coverage

The folder, pin and bookmark mutations (`decks.createFolder()`,
`decks.updateFolder()`, `decks.deleteFolder()`, `decks.addDeckToFolder()`,
`decks.removeDeckFromFolder()` and `decks.pin()`, `unpin()`, `reorderPins()`,
`bookmark()`, `unbookmark()`) run on `moxfield-api/strict` against their
fixtures in `decks.folders.test.ts`, `decks.organize.test.ts` and
`decks.organize.surface.test.ts`, and live in the authenticated lifecycle
(which cleans up its folder and deck). Folder names only accept letters,
numbers, spaces and hyphens. Folder create and update answer with a folder; the
other calls answer without a body.

## Co-author coverage

The co-author surface (`decks.authorRequests()`, `requestAuthor()`,
`acceptAuthorRequest()`, `rejectAuthorRequest()`, `removeAuthor()` and
`allowEditing()`) runs on `moxfield-api/strict` against its fixtures in
`decks.authors.test.ts` and `decks.authors.surface.test.ts`. The authenticated
lifecycle covers `authorRequests()` and `allowEditing()` live; the request,
accept, reject and remove mutations need a second account, so only their
request shape is verified against the web client (requesting the owner answers
`400` and removing the owner `404`). The mutations answer without a body except
`requestAuthor()`, which returns the invited author.

## Social deck coverage

The deck social surface (`decks.like()`, `decks.unlike()`,
`decks.addComment()`, `comments.edit()`, `comments.delete()`,
`comments.reply()`, `comments.like()` and `comments.unlike()`) runs on
`moxfield-api/strict` against its fixtures in `decks.likes.test.ts`,
`decks.social.test.ts`, `comments.api.test.ts` and
`decks.social.surface.test.ts`, and live in the authenticated lifecycle (which
removes its replies and comments again). The like and reaction calls answer with
`{ likeCount }`; the edit and delete calls answer without a body. Comment
authors may omit `displayName`.

## Before committing

Run `bun run lint:fix`. Pre-push hooks run `bun run test`, `bun run lint:fix`, and `bun run typecheck`.
