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
- API-facing tests live in `test/` and exercise the public entry against the real Moxfield API. They are opt-in because the API can be blocked by Cloudflare from CI runners; run them with `bun run test:integration`, which sets `MOXFIELD_INTEGRATION=1` so the preload skips MSW. The suite injects `test/fetcher/index.ts`: it uses `node-tls-client` when that package is installed and falls back to the system curl otherwise (`MOXFIELD_FETCHER=curl` forces curl). Install it locally with `bun add -d node-tls-client` when curl cannot pass Cloudflare. Set `MOXFIELD_AUTH_FILE` to the JSON written by `moxfield-api login` to run the authenticated `decks.list` case; the test writes the rotated refresh token back, so point it at a copy if you do not want the original rotated. The suite keeps the conditional schema strictness on purpose: a failure there means Moxfield added or removed a field and the schema needs updating. `bun run test:all` runs the unit suite and then the integration suite.

`test:integration` needs the system `curl`; without it the suite fails with a spawn error. Cloudflare may still block a given network regardless of transport: a typed `MoxfieldError` with status `403` means the network is blocked, not that the API contract changed.

## Creation endpoints

The creation methods (`decks.create()`, `decks.clone()`, `decks.importText()`, `decks.importFile()` and `decks.remotePreview()`) are exercised by the unit suite on `moxfield-api/strict` against their fixtures (`decks.creation.test.ts`), not by `test:integration`: the opt-in suite runs against a real account, and creating, cloning or importing there would write decks to it. `remotePreview()` is the exception that could be probed live, because it only reads a third-party URL.

## Deck card coverage

The whole card surface (`addCard()`, `updateCard()`, `removeCard()`,
`moveCard()`, `setCommanders()`, the companion pair, the finish, edition and
printing methods, the overrides and `edhrec()`) runs on `moxfield-api/strict`
against the fixtures in `decks.cards.test.ts`, not by `test:integration`: the
mutations need a signed-in account and writing to it from CI is out of the
question.

The ten card mutations need a signed-in session and Moxfield rejects anonymous
writes, so their fixtures are **derived**, not recorded: each answer comes from
the deck editor's own response handling and from the reverse-engineered OpenAPI
document. `deck-edhrec.json` is the exception — it is a recorded payload of
`POST /v2/decks/{publicId}/edhrec`, which answers for any public deck. A
`/strict` failure on a card fixture therefore means the derived shape drifted
from what Moxfield now sends; the fastest confirmation is to run the method once
with a real session.

## Deck editing coverage

The deck editing surface (`decks.update()`, `decks.setVisibility()`,
`decks.saveBoards()`, `decks.setViewSettings()`, `decks.resetViewSettings()`,
`decks.setMyViewSettings()` and `decks.resetMyViewSettings()`) runs on
`moxfield-api/strict` against its fixtures in `decks.edit.test.ts` and
`decks.edit.surface.test.ts`, not by `test:integration`: the mutations need a
signed-in account. The view-settings calls answer without a body; the update and
visibility answers reuse the full deck fixture, and the bulk-edit result is a
derived `{ isSuccessful }` answer.

## Deck settings and tag coverage

The primer, bracket and card-tag surface (`decks.setPrimer()`,
`decks.setBracket()`, `decks.setCardTags()` and the `tags` class: `list()`,
`update()`, `delete()`, `rename()`, `deleteAll()`, `deleteGlobal()`,
`deleteDeck()`, `recentCardTags()` and `recentDeckTags()`) runs on
`moxfield-api/strict` against its fixtures in `decks.tags.test.ts`, `decks.tags.surface.test.ts` and
`card-tags.api.test.ts`, not by `test:integration`: the mutations need a
signed-in account. The bracket answer and the card-tag pages are **derived** from
the deck editor's response handling and the reverse-engineered API surface; `PUT
/v1/decks/{id}/primer`, the tag updates, the rename and the delete calls answer
without a body and use the empty contract.

## Deck delete coverage

`decks.delete()` runs on `moxfield-api/strict` against the empty contract in
`decks.delete.test.ts` and `decks.delete.surface.test.ts`, not by
`test:integration`: deleting a deck writes to the signed-in account. The call
answers without a body and rejects blank ids before sending. Restoring deleted
decks is not exposed: `DELETE /decks/deleted/{id}` answers `401` to a normal
session and the web app stores its result under `modDeletedDecks`, so it is a
moderator-only endpoint.

## Deck organization coverage

The folder, pin and bookmark mutations (`decks.createFolder()`, `decks.updateFolder()`,
`decks.deleteFolder()`, `decks.addDeckToFolder()`, `decks.removeDeckFromFolder()` and `decks.pin()`, `unpin()`,
`reorderPins()`, `bookmark()`, `unbookmark()`) run on `moxfield-api/strict`
against their fixtures in `decks.folders.test.ts`, `decks.organize.test.ts`
and `decks.organize.surface.test.ts`, not by `test:integration`: they write to
the signed-in account. Folder create and update answer with a folder; the other
calls answer without a body.

## Co-author coverage

The co-author surface (`decks.authorRequests()`, `requestAuthor()`,
`acceptAuthorRequest()`, `rejectAuthorRequest()`, `removeAuthor()` and
`allowEditing()`) runs on `moxfield-api/strict` against its fixtures in
`decks.authors.test.ts` and `decks.authors.surface.test.ts`, not by
`test:integration`: every mutation writes to the signed-in account. The
requests list answers with the pending items; the mutations answer without a
body except `requestAuthor()`, which returns the invited author.

## Social deck coverage

The deck social surface (`decks.like()`, `decks.unlike()`,
`decks.addComment()`, `comments.edit()`, `comments.delete()`,
`comments.reply()`, `comments.like()` and `comments.unlike()`) runs on
`moxfield-api/strict` against its fixtures in `decks.likes.test.ts`,
`decks.social.test.ts`, `comments.api.test.ts` and
`decks.social.surface.test.ts`, not by `test:integration`: every mutation writes
to the signed-in account. The like and reaction calls answer with `{ likeCount }`;
the edit and delete calls answer without a body.

## Before committing

Run `bun run lint:fix`. Pre-push hooks run `bun run test`, `bun run lint:fix`, and `bun run typecheck`.
