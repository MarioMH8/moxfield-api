# moxfield-api

## 2.2.0

### Minor Changes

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

- 35e8816: feat: add `DeckSearchApi` and `CardsNamedApi`
  - `MoxfieldApi#deckSearch.search(options)` — single-page wrapper around the Moxfield decks search endpoint with full Zod-validated options (filter by commander, format, bracket, hub, deck name, author, partner/companion/contained cards, sortable by likes/views/updates/comments/colors/format/bracket, selectable SFW/NSFW endpoint via `sfw` flag).
  - `MoxfieldApi#deckSearch.searchTop(options)` — convenience helper that auto-paginates across multiple search pages to aggregate up to `limit` results.
  - `MoxfieldApi#cardsNamed.findByName(q, count)` and `findFirstByName(q)` — fuzzy card-name lookup.

- 18779eb: feat(users): add user lookups
  - `MoxfieldApi#users.findById(userName)` — fetches a public user profile (`GET /v1/users/{userName}`), including badge objects, follower/deck counts and visibility settings.
  - `MoxfieldApi#users.search(filter, { pageNumber, pageSize })` — single-page user search (`GET /v2/users/search-sfw`) with pagination metadata. The filter is validated client-side (at least 3 characters) so Moxfield's `400` is never reached.
  - `MoxfieldApi#users.top()` — fetches the newest, most viewed and most followed users plus the spotlight profile (`GET /v2/users/top`).
  - New Zod schemas: `BadgeSchema`, `UserProfileSchema`, `UserSummarySchema`, `UserSearchSchema`, `UserTopSchema`.

### Patch Changes

- 02c2a99: fix(fetcher): send a browser-like `User-Agent` by default and throw a `MoxfieldError` (with status, statusText, content-type and a short body snippet) instead of a `SyntaxError` when Moxfield or Cloudflare answers with non-JSON, for example the HTML `403` served to datacenter IPs.
- ced24f9: Make `deckSearch` `q` filter by deck name (mapped to `deckName`) and add the missing `filter`, `board`, `commanderSignatureSpellCardId`, `partnerSignatureSpellCardId`, `includePinned`, and `showIllegal` search options.
- b9f4fb3: fix(schema): tolerate removed `prices.lastUpdatedAtUtc` and `deckSearch` `matchedCards`/`matchTypes`; `PricesType.lastUpdatedAtUtc` widens from `Date` to `Date | null | undefined`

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
