![banner.png](.idea%2Fbanner.png)

<h1 align="center">
  moxfield-api
</h1>

<p align="center">
  A JavaScript library for <a href='https://moxfield.com' target='_blank'>moxfield.com</a> written in TypeScript.
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/moxfield-api" rel="nofollow">
        <img src="https://img.shields.io/npm/v/moxfield-api?style=flat-square" alt="npm" style="max-width: 100%;">
    </a>
    <a href="https://github.com/MarioMH8/moxfield-api">
        <img src="https://img.shields.io/github/issues/mariomh8/moxfield-api?style=flat-square" alt="GitHub issues" style="max-width: 100%;">
    </a>
</p>

## Table of Contents

- [Installation](#installation)
- [Authenticated sessions](#authenticated-sessions)
- [Documentation](#documentation)
    - [Decklist](#decklist)
        - [`findById(id: string): Promise<DeckListType>`](#findbyidid-string-promisedecklisttype)
        - [`export(idOrUrl: string, format: DeckExportFormat): Promise<string>`](#exportidorl-string-format-deckexportformat-promisestring)
        - [`comments(idOrUrl: string, options?: DeckCommentsOptions): Promise<DeckCommentsType>`](#commentsidorl-string-options-deckcommentsoptions-promisedeckcommentstype)
        - [`replies(commentId: string, options?: DeckCommentRepliesOptions): Promise<DeckCommentsType>`](#repliescommentid-string-options-deckcommentrepliesoptions-promisedeckcommentstype)
        - [`history(idOrUrl: string, options?: DeckHistoryOptions): Promise<DeckHistoryType>`](#historyidorl-string-options-deckhistoryoptions-promisedeckhistorytype)
        - [`filter(idOrUrl: string, query: string): Promise<string[]>`](#filteridorl-string-query-string-promisestring)
        - [`primer(idOrUrl: string): Promise<DeckPrimerType>`](#primeridorl-string-promisedeckprimertype)
    - [Deck Search](#deck-search)
        - [`search(options?: DeckSearchOptions): Promise<DeckSearchType>`](#searchoptions-decksearchoptions-promisedecksearchtype)
        - [`searchTop(options: DeckSearchTopOptions): Promise<DeckSearchType>`](#searchtopoptions-decksearchtopoptions-promisedecksearchtype)
    - [My Decks](#my-decks)
        - [`list(): Promise<DeckOverviewType>`](#list-promisedeckoverviewtype)
    - [My Account](#my-account)
        - [`startup(): Promise<AccountContextType>`](#startup-promiseaccountcontexttype)
        - [`logout(): Promise<void>`](#logout-promisevoid)
        - [`logoutEverywhere(): Promise<void>`](#logouteverywhere-promisevoid)
    - [Cards Named](#cards-named)
        - [`findByName(q: string, count?: number): Promise<{ cards: CardType[] }>`](#findbynameq-string-count-number-promisecardsnamedtype)
        - [`findFirstByName(q: string): Promise<CardType | undefined>`](#findfirstbynameq-string-promisecardnamedtype--undefined)
    - [Users](#users)
        - [`findById(username: string): Promise<UserProfileType>`](#findbyidusername-string-promiseuserprofiletype)
        - [`search(filter: string, options?: UserSearchOptions): Promise<UserSearchType>`](#searchfilter-string-options-usersearchoptions-promiseusersearchtype)
        - [`top(): Promise<UserTopType>`](#top-promiseusertoptype)
        - [Decks by user](#decks-by-user)
    - [Hubs](#hubs)
        - [`list(options?: HubListOptions): Promise<HubSearchType>`](#listoptions-hublistoptions-promisehubsearchtype)
    - [Commander](#commander)
        - [`gameChangers(): Promise<CardType[]>`](#gamechangers-promisecardtype)
        - [`extraTurns(): Promise<CardType[]>`](#extraturns-promisecardtype)
        - [`massLandDenial(): Promise<CardType[]>`](#masslanddenial-promisecardtype)
- [Contributing](#contributing)

## Installation

```bash
npm install --save moxfield-api
```

**Using bun**

```bash
bun add moxfield-api
```

The package has no runtime dependencies. Responses are parsed from JSON and
trusted; a field that Moxfield changes or renames reaches you with a type that no
longer matches the payload. If you want every response validated against the
published types, use the `moxfield-api/strict` entrypoint, which needs `zod` as
an optional peer dependency:

```bash
npm install --save moxfield-api zod
```

```ts
import MoxfieldApi from 'moxfield-api/strict';

// Same options as the default entrypoint, including `fetcher`:
const api = new MoxfieldApi();
// Every response is now validated; a payload that stops matching its schema
// throws a ZodError instead of being cast.
```

`moxfield-api` and `moxfield-api/strict` expose the same methods, the same types
and the same options. Timestamps such as `createdAtUtc` or `released_at` are
`Date` objects in both entries: the default entry rebuilds them while parsing
JSON, the strict one does it through `z.coerce.date()`.

## Authenticated sessions

The endpoints that need an account (the deck library via `decks.list()`, private
decks, and the private surfaces that follow) answer `401` to an anonymous request.
Pass the session captured from a real sign-in:

```ts
import MoxfieldApi from 'moxfield-api';

const api = new MoxfieldApi({
  auth: {
    // Receives the rotated refresh token; see "Rotation" below.
    onRefresh: token => persist(token),
    // Value of the `refresh_token_<userId>` cookie.
    refreshToken: 'b42ef10a-…',
    // `user_id` from the sign-in response.
    userId: 'APbWA',
  },
});
```

Every request then carries `Authorization: Bearer <access_token>` and
`X-Session-User: <user_id>`, unless that request already sets `Authorization`
itself. Without a session, a `401` throws `UnauthenticatedMoxfieldError`.

The sign-in cannot be automated. Moxfield protects `POST /v2/account/token` with
a single-use Cloudflare Turnstile token that only a person can produce in a
browser, so the session is captured once, from the browser, and reused:

- `accessToken` is a JWT that lasts **15 minutes** (`expiration` tells you when).
  It is enough for a short script:

  ```ts
  const api = new MoxfieldApi({
    auth: { accessToken: 'eyJ…', expiration: new Date('2026-12-14T10:48:04Z'), userId: 'APbWA' },
  });
  ```
- `refreshToken` is the `refresh_token_<userId>` cookie and lasts **30 days**.
  With it the library renews the bearer token by itself, on the next request or
  after a `401`, and retries the request once. Concurrent requests share a single
  refresh.
- **Rotation**: Moxfield rotates the refresh cookie on refresh and keeps the
  previous value valid only for a short grace window. The library stores the new
  value and reports it through `onRefresh`, so persist it; if you do not, the
  next process starts with a token that is about to die.

Signing in is a human step. Capture it once with the helper: it opens the
browser already installed on your machine (Playwright's bundled Chromium is
rejected by Turnstile), waits for you to sign in and solve the challenge, and
writes the session to `$XDG_CONFIG_HOME/moxfield-api/auth.json` with mode `600`:

```bash
npm install --save-dev playwright-core
npx moxfield-api login
```

The file holds `userId`, `refreshToken` and the optional `accessToken`, plus
`username` and `capturedAt`; `MoxfieldAuthOptions` ignores the extras. Running
the helper again reuses the browser profile and skips the login form while the
stored session still works; `--fresh` ignores it. The stored `accessToken` may
already be expired: the client renews it on the next `401`.

### Using the file

Read it once at startup and let `onRefresh` write the rotated token back, or the
session dies at the first renewal:

```ts
import { chmodSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

import MoxfieldApi from 'moxfield-api';

const file = path.join(homedir(), '.config', 'moxfield-api', 'auth.json');
const auth = JSON.parse(readFileSync(file, 'utf8')) as { refreshToken: string; userId: string };

const api = new MoxfieldApi({
  auth: {
    ...auth,
    onRefresh: token => {
      writeFileSync(file, JSON.stringify({ ...auth, refreshToken: token }, undefined, 2));
      chmodSync(file, 0o600);
    },
  },
});
```

Outside a browser, pass a Cloudflare-capable `fetcher` as well: the global
`fetch` is answered with `403 text/html` (see Installation). Keep the browser
closed while the script runs, or copy the values again: the app and the library
share one rotating token and invalidate each other.

The browser profile keeps its own copy of the refresh cookie under
`$XDG_CACHE_HOME/moxfield-api/profile`; delete that folder and the file to remove
every trace. No password is stored and none is handed to this package.

## Documentation

### Decklist

#### `findById(id: string): Promise<DeckListType>`

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const decklist = await moxfield.decklist.findById('https://moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA'); // OR oEWXWHM5eEGMmopExLWRCA
```

#### `export(idOrUrl: string, format: DeckExportFormat): Promise<string>`

Returns a deck in one of the text formats Moxfield generates for its export/import buttons. Accepts a public deck id or a deck URL, like `findById`. The raw `text/plain` body is returned verbatim, with no parsing.

The deck is resolved first because the export endpoint needs the deck's `exportId`, so each call costs two requests.

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const plaintext = await moxfield.deckList.export('https://moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA', 'plaintext');
const arena = await moxfield.deckList.export('oEWXWHM5eEGMmopExLWRCA', 'mtga');
```

| Format | Description |
|---|---|
| `full` | Includes set and collector number |
| `plaintext` | Default plaintext list (`1 Card Name`) |
| `mtga` | Magic: The Gathering Arena import format |
| `mtgo` | Magic Online import format |

An unsupported format is rejected before any request is made. An unknown deck, or a deck without an export id, throws a `MoxfieldError` with status `404`.

#### `comments(idOrUrl: string, options?: DeckCommentsOptions): Promise<DeckCommentsType>`

Fetches one page of a deck's comments. Accepts a public deck id or a deck URL, like `findById`. The page has the same pagination shape as the other paginated helpers (`pageNumber`, `pageSize`, `totalPages`, `totalResults`, `data`).

`replyCount` controls how many replies each comment carries inline. Replies are comments themselves and are typed recursively (`DeckCommentType.replies`), but Moxfield omits the `replies` array on replies embedded this way; it is present (possibly empty) on top-level comments and on replies fetched with `replies()`.

```typescript
const page = await moxfield.deckList.comments('oEWXWHM5eEGMmopExLWRCA', {
  pageNumber: 1,
  pageSize: 25,
  replyCount: 3,
  sortDirection: 'descending',
});

for (const comment of page.data) {
  console.log(comment.createdByUser.userName, comment.text, comment.replyCount);

  const replies = comment.replies ?? [];
  for (const reply of replies) {
    console.log('  ↳', reply.text);
  }
}
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Comments per page, 1–100 (Moxfield caps larger values at 100) |
| `replyCount` | `number` | Replies embedded in each comment |
| `sortDirection` | `'ascending' \| 'descending'` | Comment order |

#### `replies(commentId: string, options?: DeckCommentRepliesOptions): Promise<DeckCommentsType>`

Fetches one page of every reply to a single comment, with the same paginated shape as `comments`.

```typescript
const replies = await moxfield.deckList.replies('rKGXb', { pageNumber: 1, pageSize: 25 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Replies per page, 1–100 |

#### `history(idOrUrl: string, options?: DeckHistoryOptions): Promise<DeckHistoryType>`

Fetches one page of the deck's change history. Each entry has `boardType`, `quantityDelta` (signed: negative means removed), `cardType`, `updatedAtUtc` and a full `card` (`CardType`).

```typescript
const history = await moxfield.deckList.history('oEWXWHM5eEGMmopExLWRCA', {
  boardFilter: 'mainboard',
  pageNumber: 1,
  pageSize: 50,
});

for (const entry of history.data) {
  console.log(entry.quantityDelta, entry.card.name, entry.updatedAtUtc);
}
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Entries per page, 1–100 |
| `boardFilter` | `BoardTypeType` | Restrict to one board (e.g. `mainboard`, `sideboard`) |

#### `filter(idOrUrl: string, query: string): Promise<string[]>`

Runs a Scryfall-style query inside a deck and returns the matching card ids. The API answers with a bare `string[]`; there is no pagination. An empty (or blank) query is rejected client-side because Moxfield answers it with `400`.

```typescript
const creatureIds = await moxfield.deckList.filter('oEWXWHM5eEGMmopExLWRCA', 't:creature');

const deck = await moxfield.deckList.findById('oEWXWHM5eEGMmopExLWRCA');
const creatures = Object.values(deck.boards.mainboard.cards).filter(entry => creatureIds.includes(entry.card.id));
```

#### `primer(idOrUrl: string): Promise<DeckPrimerType>`

Fetches the deck primer: the author's long-form markdown plus `lastUpdatedAtUtc` and `lastUpdatedByUser`. `content` is an empty string when the deck has no primer.

Accepts a public deck id or deck URL, like `findById`, but the primer endpoint is keyed by the deck's **internal** id (`DeckListType.id`). The deck is resolved first to read that id, so each call costs two requests.

```typescript
const primer = await moxfield.deckList.primer('oEWXWHM5eEGMmopExLWRCA');

console.log(primer.lastUpdatedByUser.displayName);
console.log(primer.content);
```

### Deck Search

#### `search(options?: DeckSearchOptions): Promise<DeckSearchType>`

Single-page wrapper around the Moxfield deck search endpoint. Returns the API response as-is, including its pagination metadata.

#### `searchTop(options: DeckSearchTopOptions): Promise<DeckSearchType>`

Aggregates up to `limit` results across multiple pages of the search endpoint. The returned pagination metadata describes the first page fetched; `data` contains the aggregated, truncated result set.

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

// Single page
const results = await moxfield.deckSearch.search({ fmt: 'commander', pageSize: 20 });

// Auto-paginate — fetches as many pages as needed to return 150 results
const bulk = await moxfield.deckSearch.searchTop({ fmt: 'commander', limit: 150 });

// Filter by commander card, sorted by most liked
const ozaiDecks = await moxfield.deckSearch.searchTop({
  commanderCardId: 'b5Xg6',
  fmt: 'commander',
  limit: 50,
  sort: 'mostLiked',
});
```

| Option | Type | Description |
|---|---|---|
| `limit` | `number` | (`searchTop` only) Total results to return, auto-paginating as needed |
| `pageNumber` | `number` | (`search` only) Starting page (default: `1`) |
| `pageSize` | `number` | Results per page (default: `min(limit, 100)` for `searchTop`) |
| `sfw` | `boolean` | Use `/v2/decks/search-sfw` (default `true`); set to `false` for the unfiltered endpoint |
| `fmt` | `string` | Format filter (e.g. `commander`, `standard`) |
| `q` | `string` | Alias for `deckName` — Moxfield has no free-text `q` parameter, so `q` filters by deck name. Ignored when `deckName` is set |
| `deckName` | `string` | Filter by deck name |
| `filter` | `string` | Free-text filter forwarded to Moxfield (exact syntax undocumented) |
| `board` | `string` | Restrict results to a board (e.g. `mainboard`, `commanders`) |
| `hubName` | `string` | Filter by hub name |
| `authorUserNames` | `string[]` | Filter by one or more author usernames |
| `commanderCardId` | `string` | Filter by commander card ID |
| `cardId` | `string` | Filter by contained card ID |
| `partnerCardId` | `string` | Filter by partner card ID |
| `companionCardId` | `string` | Filter by companion card ID |
| `commanderSignatureSpellCardId` | `string` | Filter by the commander's signature spell card ID |
| `partnerSignatureSpellCardId` | `string` | Filter by the partner's signature spell card ID |
| `includePinned` | `boolean` | Whether to include pinned decks |
| `showIllegal` | `boolean` | Whether to include decks that are illegal in their format |
| `sort` | `'mostLiked' \| 'mostViewed' \| 'recent'` | Convenience sort shorthand |
| `sortType` | `'colors' \| 'comments' \| 'created' \| 'deckBracket' \| 'format' \| 'likes' \| 'updated' \| 'views'` | Sort field (case-insensitive) |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |
| `minBracket` | `number` | Minimum bracket filter |
| `maxBracket` | `number` | Maximum bracket filter |

> **Pagination cap:** Moxfield caps `totalResults` at `10000` for every search, so `searchTop` cannot paginate beyond that many results.

### My Decks

The deck library has one read for the whole collection (`list`) and one per view: the folders, the deleted decks, the bookmark lists around a deck, the signed-in viewer's state for it, its bulk edit text, and the four personal searches. Every read needs a session and throws `UnauthenticatedMoxfieldError` without `auth`; `folders` and the searches accept pagination, and the searches return a deck search page (`PersonalDeckSearchType` for `searchPersonal`, which adds the deck's folder).

| Method | Endpoint | Returns |
| --- | --- | --- |
| `list()` | `GET /v3/decks` | `DeckOverviewType` — every deck plus `pinnedDeckIds` |
| `folders(options)` | `GET /v1/deck-folders` | `DeckFolderListType` — one page of folders |
| `deleted(username)` | `GET /decks/{username}/deleted` | `DeletedDecksType` — the deleted decks of a user |
| `bookmarks(internalId)` | `GET /v2/decks/all/{internalId}/bookmarks` | `BookmarksType` — one page of the lists that contain the deck |
| `viewer(publicId)` | `GET /v2/decks/all/{publicId}/viewer` | `DeckViewerType` — ownership, likes, pins, bookmarks and the card maps |
| `bulkEdit(publicId)` | `GET /v2/decks/{publicId}/bulk-edit` | `DeckBulkEditType` — the decklist text of each board |
| `searchLiked(options)` | `GET /v2/decks/liked/search` | `DeckSearchType` — the decks the account liked |
| `searchFollowed(options)` | `GET /v2/decks/followed/search` | `DeckSearchType` — the decks the account follows |
| `searchPersonal(options)` | `GET /v2/decks/personal/search` | `PersonalDeckSearchType` — the decks of the account, each with its folder |
| `searchBookmarked(options)` | `GET /v1/decks/bookmarked/search` | `DeckSearchType` — the decks the account bookmarked |

#### `folders(options?: DeckFoldersOptions): Promise<DeckFolderListType>`

Lists the folders of the signed-in account (`GET /v1/deck-folders`) with the same pagination metadata as the other paginated helpers (`pageNumber`, `pageSize`, `totalPages`, `totalResults`). `filter` is a **case-insensitive substring match** on the folder name, so `Comm` finds `Commander` and `Commander/Precons`; a blank filter lists every folder. Each folder carries its `id`, the full path in `name` and its timestamps (`createdAtUtc`, `lastUpdatedAtUtc`), and it needs a session: without `auth` the call throws `UnauthenticatedMoxfieldError`.

```ts
import MoxfieldApi from 'moxfield-api';

const api = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const folders = await api.decks.folders({ pageSize: 50 });

const precons = folders.data.find(folder => folder.name === 'Commander/Precons');
```

#### `list(): Promise<DeckOverviewType>`

Fetches every deck of the signed-in account in one request, **including private and unlisted decks** that an anonymous request cannot see. It needs a session: without `auth` Moxfield answers `401` and the call throws `UnauthenticatedMoxfieldError`.

```ts
import MoxfieldApi from 'moxfield-api';

const api = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const { decks, pinnedDeckIds } = await api.decks.list();

const pinned = pinnedDeckIds.map(id => decks.find(deck => deck.id === id)).filter(deck => deck !== undefined);
```

`pinnedDeckIds` references `decks[].id` (the deck's internal id), not `decks[].publicId`, and keeps the order Moxfield returns them in; `isPinned` is the same fact per deck. Each deck carries its `folder` (`id` and the full path in `name`), its `visibility` and the same summary fields the deck search returns. To read the cards of one of those decks, pass its `publicId` to `deckList.findById`.

#### `bookmarks(internalId: string): Promise<BookmarksType>`

Lists the bookmark lists (Moxfield calls them "lists") that contain one deck (`GET /v2/decks/all/{internalId}/bookmarks`), one page at a time. `internalId` is the internal `decks[].id` from `decks.list()` — not the `publicId`. The page carries the usual pagination metadata, and each list has its `id`, `name`, `description`, `deckCount`, `visibility`, owner and timestamps. It needs a session; without `auth` it throws `UnauthenticatedMoxfieldError`.

```ts
const { decks } = await api.decks.list();
const deck = decks.at(0);

if (deck !== undefined) {
  const lists = await api.decks.bookmarks(deck.id);
  const names = lists.data.map(list => list.name);
}
```

#### `viewer(publicId: string): Promise<DeckViewerType>`

Reads the signed-in viewer's state for one deck (`GET /v2/decks/all/{publicId}/viewer`): `isOwner`, `isLiked`, `isPinned` and `isBookmarked`, plus the `tags`, `preferredPrintings` and `collection` maps the deck page reads (passed through as records). `publicId` is the same id `deckList.findById()` takes. It needs a session; without `auth` it throws `UnauthenticatedMoxfieldError`.

```ts
const viewer = await api.decks.viewer('deck-01-public');

const isMine = viewer.isOwner;
const alreadySaved = viewer.isBookmarked;
```

#### `bulkEdit(internalId: string): Promise<DeckBulkEditType>`

Reads the bulk edit view of one deck (`GET /v2/decks/{publicId}/bulk-edit`). `boards` maps each board type to its decklist text — exactly what the bulk edit textarea shows — and the flags (`pricingProvider`, `allowMultiplePrintings`, `usePrefPrintings`, `ignoreFlavorNames`) choose how the editor resolves printings. `publicId` is the `decks[].publicId` from `decks.list()`. It needs a session; without `auth` it throws `UnauthenticatedMoxfieldError`.

```ts
const bulk = await api.decks.bulkEdit('deck-01-public');

const mainboardText = bulk.boards.mainboard ?? '';
```

#### `searchLiked(options?: LibrarySearchOptions): Promise<DeckSearchType>`

Runs the personal search of the decks the signed-in account liked (`GET /v2/decks/liked/search`). It is a normal deck search page: the items and the pagination metadata are the same `deckSearch.search()` returns, so `pageNumber` and `pageSize` are accepted and validated like everywhere else. It needs a session; without `auth` it throws `UnauthenticatedMoxfieldError`.

```ts
const liked = await api.decks.searchLiked({ pageSize: 20 });
```

#### `searchFollowed(options?: LibrarySearchOptions): Promise<DeckSearchType>`

The same page for the decks the account follows (`GET /v2/decks/followed/search`), with the same options and the same need for a session.

```ts
const followed = await api.decks.searchFollowed({ pageNumber: 2, pageSize: 20 });
```

#### `searchPersonal(options?: LibrarySearchOptions): Promise<DeckSearchType>`

Searches the decks of the signed-in account itself (`GET /v2/decks/personal/search`). Unlike `decks.list()`, which returns the whole library in one payload, this is a paginated search page; unlike the other personal searches, each item also carries the `folder` the deck lives in, so it returns `PersonalDeckSearchType`.

```ts
const mine = await api.decks.searchPersonal({ pageSize: 50 });

const foldered = mine.data.filter(deck => deck.folder !== undefined);
```

#### `searchBookmarked(options?: LibrarySearchOptions): Promise<DeckSearchType>`

Searches the decks the account bookmarked (`GET /v1/decks/bookmarked/search`). It takes the same pagination options and needs a session like the other personal searches.

```ts
const bookmarked = await api.decks.searchBookmarked();
```

### My Account

#### `startup(): Promise<AccountContextType>`

Bootstraps the whole context of the signed-in account in one request: the session credentials, the profile, the users it follows, the wish list and the Commander card lists. It authenticates with the refresh cookie, like a renewal does, so the session needs `refreshToken`; without one the call throws `UnauthenticatedMoxfieldError` before making any request.

```ts
import MoxfieldApi from 'moxfield-api';

const api = new MoxfieldApi({
  auth: {
    onRefresh: refreshToken => saveRefreshToken(refreshToken),
    refreshToken: 'b42ef10a-…',
    userId: 'APbWA',
  },
});

const context = await api.account.startup();

const gameChangers = Object.keys(context.allLists.gameChangers);

const summary = `${context.refresh.user_name}: ${gameChangers.length} game changers, wish list ${context.wishList.deck.publicId}`;
```

The answer carries a fresh bearer token and a rotated refresh cookie, and the session adopts both: every later request uses the new token and `onRefresh` receives the value to persist. `refresh.preferences` and `refresh.view_settings` are the deck builder's per-user settings: the library types the flags it documents as optional, because Moxfield adds and removes them.

The context has one schema per section, and each one is exported as a type of its own: `AccountRefreshType` (credentials, profile and settings), `AccountFollowsType`, `AccountWishListType` and `AccountListsType` (the Commander card lists).

#### `logout(): Promise<void>`

Closes the current session (`POST /v2/account/logout`). The refresh cookie it invalidates stops working, so the caller has to sign in again to get a new one. It needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` instead of sending an anonymous request.

```ts
await api.account.logout();
```

#### `logoutEverywhere(): Promise<void>`

Revokes every session of the account (`POST /v1/account/logout-everywhere`), including the ones opened on other devices, so every stored refresh cookie stops working. It needs `auth` and throws `UnauthenticatedMoxfieldError` without a session.

```ts
await api.account.logoutEverywhere();
```

Both calls resolve with nothing: Moxfield answers `204 No Content`, so there is no body to read.

### Cards Named

#### `findByName(q: string, count?: number): Promise<{ cards: CardType[] }>`

Fuzzy card name search. Returns up to `count` matching cards (default: `10`).

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const results = await moxfield.cardsNamed.findByName('Ozai', 5);
```

#### `findFirstByName(q: string): Promise<CardType | undefined>`

Returns the single best match for a card name, or `undefined` if none found.

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const card = await moxfield.cardsNamed.findFirstByName('Ozai, the Phoenix King');
```

### Users

#### `findById(username: string): Promise<UserProfileType>`

Fetches a public user profile by its exact Moxfield user name. The profile includes follower/following/deck counts, the "user since" date, visibility settings, external sites and the full badge objects.

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const profile = await moxfield.users.findById('Au57inC');
```

Unknown users throw a `MoxfieldError` with status `404`.

#### `search(filter: string, options?: UserSearchOptions): Promise<UserSearchType>`

Single-page wrapper around the user search endpoint, with the same pagination metadata as deck search (`pageNumber`, `pageSize`, `totalPages`, `totalResults`, `data`).

Moxfield rejects filters shorter than 3 characters with a `400`, so the filter is validated client-side and a `TypeError` is thrown before any request is made.

```typescript
const page = await moxfield.users.search('aur', { pageNumber: 1, pageSize: 20 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |

#### `top(): Promise<UserTopType>`

Fetches the public top-users payload: `topNewestUsers`, `topViewedUsers`, `topFollowedUsers` and `spotlightUser`. The first three are user summaries (`userName`, `displayName`, `profileImageUrl` when available, `badges`); the spotlight is a full profile.

```typescript
const top = await moxfield.users.top();

for (const user of top.topViewedUsers) {
  console.log(user.userName);
}
```

#### Decks by user

The users surface does not expose a decks endpoint. Use the deck search `authorUserNames` filter instead:

```typescript
const decks = await moxfield.deckSearch.searchTop({
  authorUserNames: ['Au57inC'],
  limit: 50,
});
```

### Hubs

#### `list(options?: HubListOptions): Promise<HubSearchType>`

Lists the named categories a deck can belong to (`cEDH`, `Casual`, `Combo`, …) with the same pagination metadata as the other paginated helpers (`pageNumber`, `pageSize`, `totalPages`, `totalResults`, `data`). Each hub has a numeric `id`, `name`, `description`, `showsInDeckList`, `createdAtUtc` and `lastUpdatedAtUtc`.

`filter` is a **case-insensitive substring match** on the hub name, not an exact name: `commander` already finds `cEDH`, while `Com` finds nine hubs. An empty filter lists every hub.

Listing is the only hub read — there is no endpoint to fetch a single hub (`GET /v1/hubs/{id}` answers `405`). Once you have a hub name, pass it to the deck search:

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const page = await moxfield.hubs.list({ filter: 'commander', pageNumber: 1, pageSize: 25 });
const cedh = page.data[0];

const decks = await moxfield.deckSearch.searchTop({ hubName: cedh?.name, limit: 50 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Hubs per page, 1–100 |
| `filter` | `string` | Case-insensitive substring match on the hub name (empty = no filter) |

### Commander

#### `gameChangers(): Promise<CardType[]>`

Fetches the Commander bracket game changer list (`GET /v1/commander/game-changers`).

#### `extraTurns(): Promise<CardType[]>`

Fetches the Commander bracket extra turn list (`GET /v1/commander/extra-turns`).

#### `massLandDenial(): Promise<CardType[]>`

Fetches the Commander bracket mass land denial list (`GET /v1/commander/mass-land-denial`).

All three endpoints answer with `{ cards: { [uniqueCardId]: Card } }`; the helpers unwrap that record and return a plain `CardType[]`, so callers never handle the map. Each card keeps its own `id`, `uniqueCardId`, name, set and the rest of the card metadata.

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const gameChangers = await moxfield.commander.gameChangers();
for (const card of gameChangers) {
  console.log(card.name);
}

const extraTurns = await moxfield.commander.extraTurns();
const landDenial = await moxfield.commander.massLandDenial();
```

> The `/v1/startup/anonymous` endpoint returns the same lists keyed by ids only (plus a tutors list) and is not exposed by this library.

## Running outside a browser

Moxfield is behind Cloudflare, which rejects non-browser TLS fingerprints with `403 text/html`. The library sends a browser `User-Agent`, but that is not enough: `fetch` in Node and Bun is blocked even from a residential IP, while a browser (or a client with a browser TLS stack) is not.

Inject a transport that passes Cloudflare:

```typescript
import MoxfieldApi from 'moxfield-api';
import { ClientIdentifier, initTLS, Session } from 'node-tls-client';

await initTLS();
const session = new Session({ clientIdentifier: ClientIdentifier.chrome_131 });

const api = new MoxfieldApi({
  fetcher: async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const headers = Object.fromEntries(new Headers(init?.headers));
    const response = await session.get(url, { headers });

    return new Response(response.body, { headers: response.headers, status: response.status });
  },
});
```

`node-tls-client` downloads a native binary on first use, so it is a dependency of your application, not of this package. A `curl` subprocess works too, at the cost of one process per request. The library keeps adding its `User-Agent`, retry and typed errors on top of the injected transport.

## Contributing

This project uses [Bun](https://bun.sh) as a runtime, test runner and bundler.

Thanks for wanting to help out! Here's the setup you'll have to do:

Clone the project

```bash
git clone git@github.com:MarioMH8/moxfield-api.git
```

Go to the project directory

```bash
cd moxfield-api
```

Install dependencies

```bash
bun install
```

Compile the project

```bash
bun run build
```

## MIT License

[Copyright 2021-2026 MarioMH](./LICENSE)
