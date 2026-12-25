# Moxfield endpoint inventory

Research note for the endpoints exposed by the Moxfield web client, with an
emphasis on what the session support unlocks. It is not a commitment: it is the
backlog the library can draw from.

## Status

Every row in the tables below carries the state of that request in `develop`,
audited against `src/api/*/*.api.ts`, `src/auth/session.ts`,
`src/schemas/input/contracts.ts` and `mcp/tools/*`:

- **implemented** — a public method or the session issues that request.
- **pending** — in the epic's surface (#191) and not delivered yet.
- **out of scope** — documented as not planned (see *Out of scope* below).

The 329 raw descriptors collapse into 239 rows: **179 implemented, 0 pending
and 60 out of scope**. The *Suggested roadmap* keeps the original sequencing
idea; the status column is what counts.

## How this list was obtained

- Read the production web client bundles served by `assets.moxfield.net`
  (`moxfield-web-2026.12.11.2`, 106 chunks). The client names every request in
  an action creator (`{ type: "…", authenticate: true, request: { url, method,
  params, data } }`), so the URL, method, payload and auth flag are the ones the
  site itself uses.
- Probed the paths in the tables anonymously from a real Brave session that
  already passed Cloudflare. `401` means the route exists and needs a session;
  `404`/`405` means the guessed version or method is wrong.
- Authenticated response bodies were **not** captured: the refresh token in
  `~/.config/moxfield-api/auth.json` no longer authenticates (the live browser
  rotates it) and the CLI browser profile has no Moxfield cookies. Shapes below
  marked *inferred* come from the client reducers, not from a live response.
- There is no OpenAPI/Swagger document (`/swagger`, `/openapi.json`, `/docs`
  all answer `404`).
- The client yields 329 unique method + path + payload descriptors: 263 ask for
  a session and 66 are public. After de-duplicating aliases and grouping
  dynamic suffixes, the tables below are the usable surface.

## Auth model (already implemented unless noted)

| Concern | Detail |
|---|---|
| Sign-in | `POST /v2/account/token` with `{ userName, password, token }`; the browser also solves Turnstile. Returns `access_token`, `user_id`, `user_name`. |
| Request headers | `Authorization: Bearer <access_token>` and `X-Session-User: <userId>` (the masked id, e.g. `QgOj2`). |
| Access token | 15 minutes. |
| Refresh | `POST /v1/account/token/refresh` with the `refresh_token_<userId>` cookie and `{ userId, isAppLogin }`. Rotates the cookie. **Implemented.** |
| Full bootstrap | `POST /v1/startup/authenticated` also accepts the refresh cookie and returns the access token plus the whole account context in one call. **Implemented** (`account.startup()`). |
| Social host | `/posts` and `/feeds/*` live on `https://social-api.moxfield.com`; `/notifications*` is also served by `https://api2.moxfield.com` (verified live). Same bearer headers. |
| Deck writes | Several mutations also require `X-Public-Deck-ID` and `X-Deck-Version` (the `version` field of the deck). |
| Client version | The web client sends `x-moxfield-version: 2026.12.11.2`. The library now sends it by default alongside browser headers (`Origin`, `Referer`, `Accept`, `Accept-Language`, `Sec-Fetch-*`, `sec-ch-ua`). |
| `-sfw` vs `-alt` | `-sfw` is the public safe-for-work variant. `-alt` is the mature-content variant and answers `401` anonymously (`/v2/decks/search-alt`, `/v2/users/search-alt`, `/v3/decks/all/alt/…`, `/v2/decks/all/{id}/history-alt`, `/v1/packages/search-alt`). |

## Implemented methods at a glance

The per-row *Status* column is authoritative; this table names the methods that
already existed when the inventory was written.

| Method | Path | Surface |
|---|---|---|
| `POST` | `/v1/account/token/refresh` | session refresh |
| `GET` | `/v3/decks` | `decks.list()` |
| `GET` | `/v3/decks/all/{publicId}` | `deckList.findById()` |
| `GET` | `/v2/decks/all/{publicId}/export?exportId=&format=` | `deckList.export()` |
| `GET` | `/v1/decks/all/{publicId}/comments` | `deckList.comments()` |
| `GET` | `/v1/comments/{commentId}/replies` | `deckList.replies()` |
| `GET` | `/v2/decks/all/{publicId}/history` | `deckList.history()` |
| `GET` | `/v2/decks/all/{publicId}/filter?q=` | `deckList.filter()` |
| `GET` | `/v1/decks/{internalId}/primer` | `deckList.primer()` |
| `GET` | `/v2/decks/search-sfw`, `/v2/decks/search` | `deckSearch.search()` |
| `GET` | `/v3/cards/named?q=&count=` | `cardsNamed.findByName()` |
| `GET` | `/v1/users/{userName}` | `users.findById()` |
| `GET` | `/v2/users/search-sfw`, `/v2/users/search` | `users.search()` |
| `GET` | `/v2/users/top` | `users.top()` |
| `GET` | `/v1/hubs` | `hubs.list()` |
| `GET` | `/v1/commander/game-changers`, `/extra-turns`, `/mass-land-denial` | `commander.*()` |

## Inventory

Priority is a suggestion, not a verdict: **P1** makes the session useful,
**P2** is the deck-writing core, **P3** is social/collection writing, **P4** is
sensitive, admin or niche.

### Session and account bootstrap (P1)

| Method | Path | Status | Auth | What it does |
|---|---|---|---|---|
| `POST` | `/v1/startup/authenticated` | implemented | refresh cookie | Full account bootstrap: `refresh.access_token`, user id/name/email, `permissions`, `preferences`, `view_settings`, `collectionPublicId`, `collectionVisibility`, `date_of_birth`, `mature_content_pref`, `follows`, `muted`, `wishList.deck`, `kickbacks`, `allLists` (commander lists). *Shape inferred.* |
| `GET` | `/v1/startup/anonymous` | implemented | public | `allLists` (`gameChangers`, `extraTurns`, `massLandDenial`, `tutors`) and `commanderBrackets.rulesVersion`/`gameChangerCategories` (`startup.anonymous()`). |
| `POST` | `/v2/account/logout` | implemented | auth | Sign out this session (`{ userId }`). |
| `POST` | `/v1/account/logout-everywhere` | implemented | auth | Revoke every session (`{ userId }`). |
| `POST` | `/v1/account/token/download` | implemented | auth | Short-lived download token (`access_token`, `token_type`, `expires_in_minutes`), used internally by `collection.download()`. |
| `GET` | `/user-devices` | out of scope | auth | List devices signed into the account. |
| `DELETE` | `/user-devices/{deviceId}` | out of scope | auth | Revoke one device. |
| `POST` | `/user-browsers` | out of scope | auth | Register a web-push subscription (`endpoint`, `auth`, `p256dh`). |
| `DELETE` | `/user-browsers` | out of scope | auth | Remove a web-push subscription. |
| `PUT` | `/v1/user-preferences` | implemented | auth | Save one or many preferences (`account.setUserPreferences()`). |
| `PUT` | `/v1/users/view-settings` | implemented | auth | Save the deck view settings (`account.setViewSettings()`). |
| `PUT` | `/v1/users/collection-visibility` | implemented | auth | Set collection visibility (`account.setCollectionVisibility()`). |
| `PUT` | `/v1/users/content-preferences` | implemented | auth | Set the mature-content preference (`account.setContentPreferences()`). |
| `POST` | `/v1/users/date-of-birth` | implemented | auth | Set the date of birth (`account.setDateOfBirth()`). |
| `GET`/`PUT` | `/v1/notifications/preferences` | implemented | auth | Read/write notification preferences (`account.notificationPreferences()` / `notifications.setPreferences()`). |
| `POST` | `/promos/check?promoId=` | out of scope | auth | Check a promo code. |
| `POST` | `/v2/collectables/{id}` | out of scope | auth | Claim a collectible. |
| `GET` | `/v1/connect/patreon` | out of scope | auth | Patreon link status. |
| `GET` | `/v1/connect/patreon/authorize-url` | out of scope | auth | Patreon OAuth URL. |
| `DELETE` | `/v1/connect/patreon` | out of scope | auth | Unlink Patreon. |

### Profile and users (P1 reads, P3 writes)

| Method | Path | Status | Auth | What it does |
|---|---|---|---|---|
| `GET` | `/v1/users/{userName}` | implemented | public | Public profile (implemented). |
| `GET` | `/v1/users/alt/{userName}` | out of scope | auth | Mature-content variant of the profile. |
| `GET` | `/v2/users/search-sfw` | implemented | public | User search, safe-for-work variant (`users.search()`). |
| `GET` | `/v2/users/search`, `/search-alt` | out of scope | public / auth | Unfiltered and mature variants; the library exposes only the SFW search and `-alt` is excluded. |
| `GET` | `/v2/users/top` | implemented | public | Top/spotlight users (`users.top()`). |
| `GET` | `/v2/users/top-alt` | out of scope | auth | Mature variant; `-alt` is excluded. |
| `GET` | `/v1/users/{userName}/followers` | implemented | public | Followers page (`users.followers()`). |
| `GET` | `/v1/users/{userName}/following` | implemented | public | Following page (`users.following()`). |
| `GET` | `/v1/users/follows` | implemented | auth | Every follow of the signed-in user (`users.follows()`). |
| `POST` | `/v1/users/follow/{userName}` | implemented | auth | Follow (`users.follow()`). |
| `POST` | `/v1/users/unfollow/{userName}` | implemented | auth | Unfollow (`users.unfollow()`). |
| `GET` | `/v1/users/blocked` | implemented | auth | Blocked users (`users.blocked()`). |
| `POST` | `/v1/users/{userName}/block` | implemented | auth | Block (`users.block()`). |
| `DELETE` | `/v1/users/blocked/{id}` | implemented | auth | Unblock (`users.unblock()`). |
| `GET` | `/v1/users/muted` | implemented | auth | Muted users (`users.muted()`). |
| `POST` | `/v1/users/{userName}/mute` | implemented | auth | Mute (`users.mute()`). |
| `DELETE` | `/v1/users/muted/{userName}` | implemented | auth | Unmute (`users.unmute()`). |
| `GET` | `/v1/users/details/{userName}` | out of scope | auth | Moderator/support-only private account details; 401 with a normal session (discarded #219). |
| `PUT` | `/v1/users/details/{userName}` | out of scope | auth | Edit account details. |
| `GET` | `/v1/users/details/search` | out of scope | auth | Search account details (admin/support). |
| `PUT` | `/v1/users/profile` | implemented | auth | Update the public profile (`account.updateProfile()`, JSON). |
| `POST`/`DELETE` | `/v1/users/profile/image` | implemented | auth | Upload/remove avatar (`account.setProfileImage()` / `deleteProfileImage()`). |
| `POST`/`DELETE` | `/v1/users/profile/background-image` | implemented | auth | Upload/remove banner (`account.setBanner()` / `deleteBanner()`). |
| `GET` | `/v2/dashboards/user` | implemented | public* | Dashboard feed (`users.dashboard()`). |
| `GET` | `/v2/dashboards/user-alt` | out of scope | auth | Mature variant; `-alt` is excluded. |

Out of scope unless explicitly requested: `POST /v1/users/{userName}/suspend`,
`DELETE …/suspend`, `DELETE /v1/users/{userName}`, badge assignment
(`/v1/users/{userName}/badges/{key}`), claims, `/ip-addresses`,
`/fingerprints`, `POST /v1/fingerprints/{…}`.

### Deck library: reads (P1)

| Method | Path | Status | Auth | What it does |
|---|---|---|---|---|
| `GET` | `/v3/decks` | implemented | auth | Own library with private/unlisted decks, folder and pins (implemented). |
| `GET` | `/v3/decks/all/{publicId}` | implemented | public | Public deck (implemented). |
| `GET` | `/v3/decks/all/alt/{publicId}` | out of scope | auth | Mature-content variant of the deck. |
| `GET` | `/v2/decks/all/{internalId}/bookmarks` | implemented | public* | Users who bookmarked a deck. The client marks it auth, but anonymous `GET` answered `200`; it needs the **internal** id. |
| `GET` | `/v2/decks/all/{internalId}/bookmarks-alt` | out of scope | auth | Mature-content variant. |
| `GET` | `/v2/decks/all/{publicId}/history-alt` | out of scope | auth | Mature-content variant of the history. |
| `GET` | `/v2/decks/{publicId}/bulk-edit` | implemented | auth | Cards in the bulk-edit shape (`ignoreFlavorNames`, `allowMultiplePrintings`). Keyed by the **public** id (`decks.bulkEdit(publicId)`). |
| `GET` | `/v2/decks/all/{publicId}/viewer` | implemented | auth | Viewer info for the signed-in user (like/bookmark state). |
| `GET` | `/v2/decks/author-requests` | implemented | auth | Pending author requests for the user's decks. |
| `GET` | `/v2/decks/mod-search` | out of scope | auth | Moderation deck search. |
| `GET` | `/v2/decks/liked/search` | implemented | public | Decks the user liked. |
| `GET` | `/v2/decks/followed/search` | implemented | public | Decks the user follows. |
| `GET` | `/v2/decks/personal/search` | implemented | auth | The user's private decks. |
| `GET` | `/v1/decks/bookmarked/search` | implemented | auth | Decks the user bookmarked. |
| `GET` | `/decks/{userName}/deleted` | out of scope | auth | Moderator/support deleted-decks view of another user (discarded #228). |
| `GET` | `/v1/decks/{internalId}/primer` | implemented | public | Primer (implemented). |
| `GET` | `/v1/decks/all/{publicId}/comments` | implemented | public | Comments (implemented). |
| `GET` | `/v1/comments/{commentId}/replies` | implemented | public | Replies (implemented). |
| `GET` | `/v1/comments/most-recent` | out of scope | auth | Moderator/support recent comments; 401 with a normal session (discarded #237/#465). |
| `GET` | `/v2/decks/all/{publicId}/history` | implemented | public | History (implemented). |
| `GET` | `/v2/decks/all/{publicId}/filter?q=` | implemented | public | Scryfall filter (implemented). |
| `GET` | `/v2/decks/all/{publicId}/export?exportId=&format=` | implemented | public | Text export (implemented). |
| `GET` | `/v2/decks/all/{publicId}/export/arena` | out of scope | public | Arena export? The client calls it; it answered `404` for a deck without the format/export id. |

### Deck library: writes (P2)

| Method | Path | Status | Notes |
|---|---|---|---|
| `POST` | `/v3/decks` | implemented | Create deck. Body: `name`, `format`, `visibility`, `commanderCardId`, `partnerCardId`, `mainboard`, `sideboard`, `maybeboard`, `importText`, `commanderSignatureSpellCardId`, `partnerSignatureSpellCardId`, `pricingProvider`, `setId`, `deckFolderId`, `usePrefPrintings`. |
| `PUT` | `/v3/decks/{publicId}/bulk-edit` | implemented | Save boards. Body: `boards`, `pricingProvider`, `usePrefPrintings`, `ignoreFlavorNames`, `allowMultiplePrintings`. Requires `X-Public-Deck-ID` + `X-Deck-Version`. |
| `POST` | `/v3/decks/{id}/import` | implemented | Import text (`importText`, `replaceAll`, `pricingProvider`, `usePrefPrintings`). |
| `POST` | `/v3/decks/{id}/import-file` | implemented | Import a file (multipart). |
| `POST` | `/v3/decks/{id}/use-cheapest` | implemented | Switch every card to its cheapest printing. |
| `POST` | `/v3/decks/{id}/use-preferred` | implemented | Switch every card to the preferred printing. |
| `PUT` | `/v2/decks/{id}` | implemented | Update metadata: name, format, description, visibility, commanders, comments flag, bracket, hubs, folder, … |
| `PUT` | `/v2/decks/{id}/visibility` | implemented | Set visibility. Requires `X-Public-Deck-ID` + `X-Deck-Version`. |
| `PUT` | `/v2/decks/{id}/view-settings` | implemented | Save view settings for other viewers. |
| `DELETE` | `/v2/decks/{id}/view-settings` | implemented | Reset them. |
| `PUT` | `/v2/decks/all/{id}/view-settings` | implemented | Save the owner's view settings. |
| `DELETE` | `/v2/decks/all/{id}/view-settings` | implemented | Reset them. |
| `POST` | `/v2/decks/{id}/cards/{board}` | implemented | Add a card. Body: `cardId`, `quantity`, `finish`, `usePrefPrinting`. Requires `X-Public-Deck-ID` + `X-Deck-Version`. |
| `PUT` | `/v2/decks/{id}/cards/{board}/{cardId}` | implemented | Update quantity/printing. Requires `X-Public-Deck-ID` + `X-Deck-Version`. |
| `DELETE` | `/v2/decks/{id}/cards/{board}/{cardId}` | implemented | Remove a card. Requires `X-Public-Deck-ID` + `X-Deck-Version`. |
| `POST` | `/v2/decks/{id}/cards/{cardId}/finish` | implemented | Set finish (foil/etched/…). |
| `PUT`/`DELETE` | `/v2/decks/{id}/cards/companions` | implemented | Set/unset the companion. |
| `POST` | `/v2/decks/{id}/edhrec` | implemented | EDHREC recommendations. |
| `POST` | `/v2/decks/{id}/edhrec/for-user` | implemented | Personalized EDHREC recommendations. |
| `PUT` | `/v2/decks/{id}/cards/{cardId}/edition` | implemented | Set the printing. |
| `POST` | `/v2/decks/{id}/cards/{cardId}/use-cheapest` | implemented | Use the cheapest printing for one card. |
| `PUT`/`DELETE` | `/v2/decks/{id}/cards/{cardId}/color-id-override` | implemented | Override/reset the color identity. |
| `POST`/`DELETE` | `/v2/decks/{id}/cards/{cardId}/use-cmc-override` | implemented | Override/reset the CMC. |
| `POST`/`DELETE` | `/v2/decks/{id}/cards/{cardId}/use-mana-cost-override` | implemented | Override/reset the mana cost. |
| `POST`/`DELETE` | `/v1/decks/{id}/cards/{cardId}/use-primary-type-override` | implemented | Override/reset the primary type. |
| `POST` | `/v1/decks/{id}/colors/include/{uniqueCardId}` | implemented | Force a card into the color identity. |
| `POST` | `/v1/decks/{id}/colors/exclude/{uniqueCardId}` | implemented | Exclude a card from the color identity. |
| `POST` | `/v4/decks/{id}/{board}/cards/{cardId}/move-to/{targetBoard}` | implemented | Move a card across boards. |
| `PUT` | `/v4/decks/{id}/commanders` | implemented | Set commanders/partner/signature spells. |
| `PUT` | `/v1/decks/{id}/primer` | implemented | Write the primer. |
| `PUT` | `/v1/decks/{id}/bracket` | implemented | Set the bracket. |
| `PUT` | `/v2/decks/{id}/cards/{cardId}/tags` | implemented | Set card tags. |
| `POST` | `/v2/decks/{id}/clone` | implemented | Clone a deck. |
| `DELETE` | `/v1/decks/{id}` | implemented | Delete a deck. |
| `DELETE` | `/decks/deleted/{id}` | out of scope | Restore a deleted deck. Moderator-only: answers `401` to a regular session (`modDeletedDecks`) and is not exposed (#412). |
| `POST`/`DELETE` | `/decks/pins/{id}` | implemented | Pin/unpin a deck. |
| `PUT` | `/decks/pins/order` | implemented | Reorder pins (`{ deckIds }`). |
| `POST`/`DELETE` | `/v1/deck-bookmarks/{id}` | implemented | Bookmark/unbookmark a deck. |
| `POST` | `/v2/decks/{id}/authors/{userId}/request` | implemented | Ask to co-author. |
| `POST` | `/v2/decks/{id}/authors/requests/accept` / `reject` | implemented | Accept/reject a co-author request. |
| `DELETE` | `/v2/decks/{id}/authors/{userId}` | implemented | Remove a co-author. |
| `POST` | `/v2/decks/{id}/authors-editing-opt-in` | implemented | Allow others to edit. |
| `POST` | `/v2/decks/{id}/moderate` | out of scope | Moderation flag. |
| `POST` | `/v2/decks/all/{id}/purge-cache` | out of scope | Purge the deck cache. |
| `POST` | `/v2/decks/remote-preview` | implemented | Import a deck from a remote URL (`remoteUrl`, `pricingProvider`). |

Deck folders:

| Method | Path | Status |
|---|---|---|
| `GET` | `/v1/deck-folders?filter=&pageNumber=&pageSize=` | implemented |
| `POST` | `/v1/deck-folders` (`{ name }`) | implemented |
| `PUT` | `/v1/deck-folders/{id}` (`{ name }`) | implemented |
| `DELETE` | `/v1/deck-folders/{id}` | implemented |
| `POST` | `/v1/deck-folders/{folderId}/decks/{deckId}` | implemented |
| `DELETE` | `/v1/deck-folders/{folderId}/decks/{deckId}` | implemented |

### Deck social (P2/P3)

| Method | Path | Status | What it does |
|---|---|---|---|
| `POST` | `/v1/decks/all/{publicId}/like` | implemented | Like a deck. |
| `POST` | `/v1/decks/all/{publicId}/unlike` | implemented | Unlike. |
| `POST` | `/v1/decks/all/{publicId}/comments` | implemented | Add a comment (`{ text }`). |
| `PUT` | `/v1/comments/{commentId}` | implemented | Edit a comment (`{ text }`). |
| `DELETE` | `/v1/comments/{commentId}?remove=` | implemented | Delete a comment. |
| `POST` | `/v1/comments/{commentId}/replies` | implemented | Reply (`{ text }`). |
| `POST` | `/v1/comments/{commentId}/like` / `unlike` | implemented | React to a comment. |
| `GET` | `/v1/comments/most-recent` | out of scope | Moderator/support recent comments; 401 with a normal session (discarded #237/#465). |

### Card and deck tags (P3)

| Method | Path | Status | What it does |
|---|---|---|---|
| `GET` | `/card-tags?pageNumber=&pageSize=&deckId=&filter=&pricingProvider=` | implemented | List tags (auth). |
| `PUT` | `/card-tags/{id}?deckId=` | implemented | Rename/edit a tag (`{ name }`). |
| `DELETE` | `/card-tags/{id}?deckId=&filterDeckId=&filter=&pricingProvider=&pageNumber=&pageSize=` | implemented | Delete a tag. |
| `PUT` | `/card-tags/rename` | implemented | Rename a tag (`{ oldName, newName }`). |
| `DELETE` | `/card-tags` | implemented | Delete every global tag. |
| `DELETE` | `/card-tags/all` | implemented | Delete all tags. |
| `DELETE` | `/decks/{deckId}/card-tags` | implemented | Delete a deck's tags. |
| `GET` | `/v1/cards/tags?pageNumber=&pageSize=` | implemented | Recent tags (auth). |
| `GET` | `/v1/decks/{deckId}/tags` | implemented | Recent tags for a deck (auth). |
| `PUT` | `/v2/decks/{deckId}/cards/{cardId}/tags` | implemented | Set the tags of one card (auth). |

### Collections (P3)

| Method | Path | Status | What it does |
|---|---|---|---|
| `POST` | `/v1/collections` | implemented | Add a card (`collection.add()`). Body requires `cardId`, `cardLanguageId` and `quantity`; optional `condition` (nearMint), `game` (paper), `finish`, `isAlter`, `isProxy`, `deckId`, `tradeBinderId`, `purchasePrice`, `notes`. Query: `setPrefPrinting`. |
| `PUT` | `/v1/collections/{id}` | implemented | Edit a collection item (`collection.update()`). Body requires `cardId`, `cardLanguageId` and `quantity`; optional fields keep their value and `null` clears optional references. |
| `DELETE` | `/v1/collections/{id}` | implemented | Remove one item (`collection.remove()`). |
| `DELETE` | `/v1/collections` | implemented | Clear the collection (`collection.clear()`). |
| `POST` | `/v1/collections/bulk/remove` | implemented | Remove many (`{ collectionCardIds }`, `collection.bulkRemove()`). |
| `POST` | `/v1/collections/bulk/move-to-trade-binder` | implemented | Move to a binder (`{ collectionCardIds, tradeBinderId }`, `collection.bulkMoveToTradeBinder()`). |
| `POST` | `/v1/collections/bulk/remove-from-trade-binder` | implemented | Remove from a binder (`collection.bulkRemoveFromTradeBinder()`). |
| `POST` | `/v1/collections/import-deck` | implemented | Import a deck (`collection.importDeck()`). Query: `publicDeckId`, `game`, `notes`, `defaultCondition`, `defaultLanguageId`, `tradeBinderId`, `pricingProvider`. |
| `POST` | `/v1/collections/import-file` | implemented | Import a CSV file (`collection.importFile()`). Multipart `file` field; query: `game`, `notes`, `defaultCondition`, `defaultCardLanguageId`, `defaultQuantity`, `tradeBinderId`, `pricingProvider`, `format` (Moxfield CSV format). |
| `POST` | `/v1/collections/import-profile` | implemented | Import a TappedOut profile (`collection.importProfile()`). JSON body: `userName`, `game`, `notes`, `defaultCondition`, `defaultCardLanguageId`, `defaultQuantity`, `tradeBinderId`, `pricingProvider`, `format` (only `tappedOut` supported for profiles). |
| `GET` | `/v1/collections/search` | implemented | Private collection search (Scryfall syntax + filters + pagination). `collection.search()`. |
| `GET` | `/v1/collections/search/{publicId}` | implemented | Public collection search. `collection.searchPublic()`. |
| `GET` | `https://api.moxfield.com/v1/collections/download` | implemented | Download the collection CSV (`collection.download()`). Query: `access_token` from `/v1/account/token/download`, `sortColumn`, `sortDirection`. Different host; validates host and CSV content type. |
| `GET` | `/v3/wishlist` | implemented | Wishlist deck. `wishlist.get()`. |
| `GET` | `/preferred-printings` | implemented | Preferred printings, paginated. `wishlist.preferredPrintings()`. |
| `GET` | `/preferred-printings/{uniqueCardId}` | implemented | Preferred printing for one card. `wishlist.preferredPrinting()`. |
| `PUT` | `/preferred-printings/{uniqueCardId}` | implemented | Set it (`{ cardId, finish }`, `wishlist.setPreferredPrinting()`). *Empty answer inferred.* |
| `DELETE` | `/preferred-printings/{uniqueCardId}` | implemented | Remove it (`wishlist.removePreferredPrinting()`). |
| `DELETE` | `/preferred-printings` | implemented | Clear all (`wishlist.clearPreferredPrintings()`). *Empty answer inferred.* |
| `POST` | `/preferred-printings/import-from-collection?clearExisting=` | implemented | Import from the collection (`wishlist.importFromCollection()`). *Empty answer inferred.* |

Trade binders:

| Method | Path | Status |
|---|---|---|
| `GET` | `/v1/trade-binders` | implemented | `tradeBinders.list()`. |
| `POST` | `/v1/trade-binders` (`{ name, description, visibility }`) | implemented | `tradeBinders.create()`. *Shape inferred.* |
| `GET` | `/v1/trade-binders/{publicId}/search` | implemented | `tradeBinders.get()`. |
| `PUT` | `/v1/trade-binders/{id}` | implemented | `tradeBinders.update()`. *Shape inferred.* |
| `DELETE` | `/v1/trade-binders/{id}?deleteCards=` | implemented | `tradeBinders.delete()`. *Shape inferred.* |
| `POST` | `/v1/trade-binders/{id}/moderate` | out of scope |

### Notifications and feed (api2 / social-api, P1/P3)

Notifications are served by `https://api2.moxfield.com`; feeds and posts use `https://social-api.moxfield.com`.

| Method | Path | Status | Auth | What it does |
|---|---|---|---|---|
| `GET` | `/notifications?limit=&action=&timestamp=` | implemented | auth | Notification feed (`notifications.list()`). |
| `GET` | `/notifications/unread-count` | implemented | auth | Unread badge count (`notifications.unreadCount()`). |
| `POST` | `/notifications/mark-as-read/all` | implemented | auth | Mark everything read (`notifications.markAllRead()`). |
| `GET` | `/feeds/timeline?limit=&timestamp=&action=` | out of scope | auth | Home timeline; social host returned 403/525 (wont-fix #237). |
| `GET` | `/feeds/context/decks/{publicId}?timestamp=&limit=&action=` | out of scope | public | Deck comment/post feed; social host returned 403/525 (wont-fix #237). |
| `GET` | `/posts/{postId}?limit=` | out of scope | public | One post; social host returned 403/525 (wont-fix #212/#283). |
| `GET` | `/posts/{postId}/replies?limit=&timestamp=&action=` | out of scope | public | Replies; social host returned 403/525 (wont-fix #212/#283). |
| `POST` | `/posts` | out of scope | auth | Create a post; social host returned 403/525 (wont-fix #212/#282). |
| `POST` | `/posts/{postId}/like` / `unlike` | out of scope | auth | React; social host returned 403/525 (wont-fix #212/#284). |
| `POST` | `/posts/{postId}/repost` / `unrepost` | out of scope | auth | Repost; social host returned 403/525 (wont-fix #212/#284). |
| `DELETE` | `/posts/{postId}` | out of scope | auth | Delete; social host returned 403/525 (wont-fix #212/#284). |
| `POST` | `/posts/{postId}/moderate` | out of scope | auth | Moderate. |
| `POST` | `/posts/meta-data` | out of scope | public | Link preview metadata; social host returned 403/525 (wont-fix #212/#284). |

### Public discovery (no session)

Cards. Every read served by `cards.*` is implemented: `/v3/cards/named`,
`/v2/cards/named`, `/v2/cards/lookup`, `/v2/cards/search`,
`/v2/cards/details/{id}`, `/v2/cards/{id}/prices`,
`/v3/cards/editions/{uniqueCardId}`, `/v3/cards/rulings/{uniqueCardId}`,
`/v1/cards/{id}`, `/v1/cards/{setCode}/{collectorNumber}`,
`/v1/cards/cheapest-printings` and `/v1/card-scanning/lookup`. The legacy
collection/user search variants and the card resync/global overrides (H29) are
out of scope: the former duplicate `/v1/collections/search` and the latter are
card-data maintenance.

| Method | Path | Status | What it does |
|---|---|---|---|
| `GET` | `/v3/cards/named?q=&count=` | implemented | Name lookup (implemented). |
| `GET` | `/v2/cards/named?fuzzy=&set=` | implemented | Fuzzy lookup. |
| `GET` | `/v2/cards/lookup?name=&set=&cn=&pricingProvider=` | implemented | Exact lookup by set + collector number. |
| `GET` | `/v2/cards/search?q=` | implemented | Full Scryfall-style card search (`{ hasMore, totalCards, data }`). |
| `GET` | `/v2/cards/search/collection?q=&page=&searchSessionId=` | out of scope | Legacy collection search; duplicates `collection.search()` (`/v1/collections/search`). |
| `GET` | `/v2/cards/search/user?q=&page=&searchSessionId=` | out of scope | Legacy user collection search; no story and duplicates `/v1/collections/search/{publicId}`. |
| `GET` | `/v2/cards/details/{id}` | implemented | Card detail + editions (`{ card, editions }`). |
| `GET` | `/v2/cards/{id}/prices?days=` | implemented | Price history (`array(days)`). |
| `GET` | `/v3/cards/editions/{uniqueCardId}` | implemented | All printings. |
| `GET` | `/v3/cards/rulings/{uniqueCardId}` | implemented | Rulings. |
| `GET` | `/v1/cards/{id}` | implemented | Card by internal id. |
| `GET` | `/v1/cards/{setCode}/{collectorNumber}` | implemented | Card by set + number. |
| `GET` | `/v1/cards/cheapest-printings?uniqueCardIds=a,b` | implemented | Cheapest printing per card. |
| `GET` | `/v1/cards/tags?pageNumber=&pageSize=` | implemented | Recent card tags (auth). |
| `GET` | `/v1/card-scanning/lookup?name=&set=&cn=` | implemented | Scanner lookup (`{ card, match }`). |
| `POST` | `/cards/{id}/resync` | out of scope | Card-data maintenance; H29 closed as wont-fix. |
| `PUT`/`DELETE` | `/v2/cards/{id}/cmc-override` | out of scope | Global card CMC override maintenance; H29 closed as wont-fix. |
| `PUT`/`DELETE` | `/v2/cards/{id}/mana-cost-override` | out of scope | Global mana-cost override maintenance; H29 closed as wont-fix. |

Sets and tournaments:

| Method | Path | Status | What it does |
|---|---|---|---|
| `GET` | `/sets` | implemented | Every set (`array(1114)`). `sets.list()`. |
| `GET` | `/sets/upcoming` | implemented | Upcoming sets (`array(5)`). `sets.upcoming()`. |
| `GET` | `/sets/{code}` | implemented | Set + cards (`{ set, cards }`, ~800 KB for `lea`). `sets.get()`. |
| `GET` | `/tournaments?format=&minDate=&maxDate=&minPlayers=&maxPlayers=&pageNumber=&pageSize=` | implemented | Paginated tournaments (`tournaments.list()`). |
| `GET` | `/tournaments/{id}` | implemented | One tournament with its decks (`tournaments.get()`). |
| `POST` | `/sets/{id}` | out of scope | Resync a set (auth). |

Packages (Moxfield's "packages" feature):

| Method | Path | Status | What it does |
|---|---|---|---|
| `GET` | `/v1/packages/search-sfw` | implemented | Public package search (`packages.search("sfw")`). |
| `GET` | `/v1/packages/search` | implemented | Unfiltered public search (`packages.search("all")`). |
| `GET` | `/v1/packages/search-alt` | out of scope | Mature-content variant (auth; `401` anonymously). |
| `GET` | `/v1/packages/liked/search`, `/followed/search`, `/bookmarked/search` | implemented | Per-view searches (`packages.search(view)`). |
| `GET` | `/v1/packages/personal/search` | implemented | Own packages (`packages.search("personal")`). |
| `GET` | `/v1/packages/mod-search` | out of scope | Moderation search (auth). |
| `GET` | `/v1/packages` | implemented | Package dashboard (`packages.list()`, auth). |
| `POST` | `/v2/packages` | implemented | Create (`packages.create()`). |
| `POST` | `/v2/packages/{publicId}/apply-to/{deckPublicId}` | implemented | Apply a package to a deck (`packages.apply()`). |
| `POST`/`DELETE` | `/packages/pins/{id}` | implemented | Pin/unpin (`packages.pin()` / `packages.unpin()`). |
| `PUT` | `/packages/pins/order` | implemented | Reorder pinned packages (`packages.reorderPins()`). |

Curated lists and episodes (P3):

| Method | Path | Status | What it does |
|---|---|---|---|
| `GET` | `/v1/curated-decks?pageNumber=&pageSize=` | implemented | Curated lists (`curatedDecks.list()`). |
| `POST` | `/v1/curated-decks` | implemented | Create (`curatedDecks.create()`). |
| `GET` | `/v1/curated-decks/{id}` | implemented | One list with its decks (`curatedDecks.get()`). |
| `PUT` | `/v1/curated-decks/{id}` | implemented | Edit (`curatedDecks.update()`). |
| `DELETE` | `/v1/curated-decks/{id}` | implemented | Delete (`curatedDecks.delete()`). |
| `GET` | `/v1/curated-decks/{id}/decks?pageNumber=&pageSize=` | implemented | Decks in the list (`curatedDecks.decks()`). |
| `POST` | `/v1/curated-decks/{id}/decks` | implemented | Add a deck (`curatedDecks.addDeck()`). |
| `DELETE` | `/v1/curated-decks/{id}/decks/{deckId}` | implemented | Remove a deck (`curatedDecks.removeDeck()`). |
| `POST` | `/v1/curated-decks/{id}/like` / `unlike` | implemented | Like/unlike (`curatedDecks.like()` / `unlike()`). |
| `GET` | `/v1/curated-decks/{id}/viewer` | implemented | Viewer state (`curatedDecks.viewer()`). |
| `GET` | `/v1/curated-decks/by-user/{userName}/all?…` | implemented | Lists by user (`curatedDecks.byUser()`). |
| `GET` | `/v1/episodes?pageNumber=&pageSize=` | out of scope | Creator/editorial surface; 401 with a normal session (H32 wont-fix). |
| `GET` | `/v1/episodes/{id}` | out of scope | Creator/editorial surface; H32 wont-fix. |
| `POST` | `/v1/episodes` | out of scope | Creator/editorial surface; 401 with a normal session (H32 wont-fix). |
| `DELETE` | `/v1/episodes/{id}` | out of scope | Creator/editorial surface; H32 wont-fix. |
| `GET` | `/v1/episodes/{id}/viewer` | out of scope | Creator/editorial surface; 401 with a normal session (H32 wont-fix). |

Other public discovery:

| Method | Path | Status | What it does |
|---|---|---|---|
| `GET` | `/v1/hubs` | implemented | Hubs (implemented). |
| `GET` | `/v1/comments/most-recent` | out of scope | Moderator/support recent comments; 401 with a normal session (discarded #237/#465). |
| `GET` | `/v1/users/{userName}/followers` / `following` | implemented | Public follower lists (`users.followers()` / `users.following()`). |
| `GET` | `/v2/dashboards/user` | implemented | Dashboard feed (`users.dashboard()`). |
| `GET` | `/v2/search?q=` | out of scope | Generic search (client helper). |
| `GET` | `/v1/end-step/{userId}/{runId}`, `/profile`, `/highlights`, … | out of scope | "End Step" feature (auth). |
| `GET` | `/moxle`, `POST /moxle/guess`, `/moxle/reset-guesses` | out of scope | Daily game (auth). |
| `GET` | `/v1/badges` | out of scope | Badge catalog (auth). |
| `GET` | `/v1/affiliates/tcgplayer/articles?format=` | out of scope | Affiliate articles (public). |
| `POST` | `/v1/affiliates/card-conduit/estimates`, `/card-trader/wishlist`, `/star-city-games/bulk-purchase` | out of scope | Affiliate bulk-purchase estimates (public). |
| `POST` | `/v1/affiliates/playedh/decks/{id}/clone-to-user` | out of scope | Clone a deck to the user (`{ name, userName, hubs }`). |
| `POST` | `/v1/affiliates/storage`, `GET /v1/affiliates/storage/{id}` | out of scope | Affiliate storage payload (public). |

### Out of scope (sensitive, admin or unrelated)

Decision recorded by H36 (#305, task #350): this surface is documented here and
in #191 but is intentionally not implemented and generates no implementation
tasks. It covers credentials and account lifecycle, account data writes and
support search, devices and web push, API keys, moderation and administration,
admin catalogs, card/set maintenance, social feed and posts retired as wont-fix,
creator/editorial episodes, mature `-alt`/unfiltered variants, unverified client
helpers, niche features (End Step, Moxle, promos, collectables, Patreon and
affiliates), Storyblok CMS content and debug tests.

- Account credentials and lifecycle: `POST /v2/account/register`,
  `/v1/account/forgot-password`, `/reset-password`, `/resend-welcome-email`,
  `/confirm-email`, `/change-password`, `/change-email`, `/change-email/request`,
  `/change-username`, `/delete/request`, `/delete/confirm`, and
  `POST /v1/account/token/download`.
- Account data writes and support search: `PUT /v1/users/details/{userName}`,
  `GET /v1/users/details/search`.
- Devices and web push: `/user-devices`, `/user-devices/{deviceId}`,
  `POST`/`DELETE /user-browsers`.
- API keys: `POST`/`DELETE /v1/users/details/{id}/api-key`.
- Moderation and administration: `/v1/moderation/*`,
  `/v1/users/{userName}/suspend`, `DELETE /v1/users/{userName}`,
  `/ip-addresses`, `/fingerprints`, `/v2/decks/mod-search`,
  `/v2/decks/{id}/moderate`, `/v2/decks/all/{id}/purge-cache`,
  `/v1/trade-binders/{id}/moderate`, `/posts/{postId}/moderate`,
  `GET /v1/packages/mod-search`, `GET /v1/comments/most-recent`,
  `GET /v1/users/details/{userName}`, `GET /decks/{userName}/deleted`, and
  `DELETE /decks/deleted/{id}` (restore, closed as won't-fix in #412).
- Card and set maintenance: `POST /cards/{id}/resync`,
  `PUT`/`DELETE /v2/cards/{id}/cmc-override`,
  `PUT`/`DELETE /v2/cards/{id}/mana-cost-override` (H29 closed as wont-fix) and
  `POST /sets/{id}` (set resync).
- Social feed and posts: `/feeds/*` and `/posts*` were retired as wont-fix
  because `social-api.moxfield.com` returned 403/525 (#212, #237).
- Admin catalogs: `POST`/`PUT`/`DELETE` for `/v1/badges`, `/v1/hubs`,
  `/v1/episodes`, `/sets/{id}`, and `POST /v1/curated-decks/{id}/moderate`.
- Creator/editorial episodes: `/v1/episodes*` is gated by creator/editorial
  permissions (401 with a normal session; H32 closed as wont-fix in #301).
- Mature or unfiltered variants: every `-alt` path and `/v2/users/search`.
- Unverified client helpers: `/v2/decks/all/{publicId}/export/arena` and
  `/v2/search`.
- Niche features: `/v1/end-step/*`, `/moxle*`, `/promos/check`,
  `/v2/collectables/*`, `/v1/connect/patreon*`, `/v1/affiliates/*`.
- Draft/CMS: `/v1/content/*` and `/v2/cdn/*` are Storyblok, not Moxfield.
- Debug: `/v1/tests/*`.

## Suggested roadmap

1. **Session bootstrap (P1).** `account.startup()` is implemented on top of
   `POST /v1/startup/authenticated`: one request returns the access token, the
   profile, permissions, preferences, follows, muted users, wishlist, kickbacks
   and the commander lists, and the session adopts the rotated cookie. The reads
   it does not cover are collection search, wishlist, trade binders,
   notifications/feed, followers/following and user details (H2, H3, H5, H6);
   deck folders are delivered and deleted decks stays out (#412).
2. **Deck writing (P2).** `decks.create`, `decks.update`,
   `decks.addCard`, `decks.updateCard`, `decks.removeCard`, `decks.moveCard`,
   `decks.setCommanders`, `decks.importText`, `decks.importFile`, `decks.clone`,
   `decks.delete`, plus folders, pins and bookmarks. This is where the session
   pays off. Capture the `X-Public-Deck-ID`/`X-Deck-Version` requirement in the
   API class, not in every caller. Restoring a deleted deck stays out (#412).
3. **Social and collection writing (P3).** Comments, likes, replies, collection
   CRUD/import, wishlist, preferred printings, trade binders, follow/block/mute,
   notification read state.
4. **Public extras (P1/P2, no auth).** Card search/details/editions/rulings/
   prices, sets, tournaments, packages. They are cheap and useful even to
   anonymous consumers, and they give the strict entrypoint more fixtures.

## Open questions

- Are all `authenticate: true` endpoints actually account-scoped, or does the
  client just reuse the flag for "needs the current user"? Live probing with a
  valid session would settle the `auth*` rows and capture the response shapes.
- `GET /v1/users/details/{userName}` is moderator/support-only and was
  discarded in #219; the account's own profile and preferences come from
  `account.startup()`.
- `POST /v1/startup/authenticated` needs the refresh cookie, not the bearer
  token. Implemented as `account.startup()`, which adopts the rotated cookie.
- Some unversioned paths (`/sets`, `/tournaments`, `/preferred-printings`,
  `/decks/pins`, `/decks/{user}/deleted`, `/card-tags`) are real and do not
  mirror a `/v1` prefix. Do not "normalise" them.

## Appendix: literal paths in the bundle

Base paths as they appear in the web client. Dynamic suffixes (`/v2/decks/{id}/cards/{board}/{cardId}`, `/v1/startup/...`, etc.) are shown in the tables above; this list is useful to check that nothing was missed. Many entries are the prefix of a `.concat(...)` chain, not a callable route by themselves.

```text
/v1/account/change-email
/v1/account/change-email/request
/v1/account/change-password
/v1/account/change-username
/v1/account/confirm-email
/v1/account/delete/confirm
/v1/account/delete/request
/v1/account/forgot-password
/v1/account/logout-everywhere
/v1/account/resend-welcome-email
/v1/account/reset-password
/v1/account/token/download
/v1/account/token/refresh
/v1/affiliates/
/v1/affiliates/card-conduit/estimates
/v1/affiliates/card-conduit/estimates/for-deck
/v1/affiliates/card-trader/wishlist
/v1/affiliates/playedh/decks/
/v1/affiliates/star-city-games/bulk-purchase
/v1/affiliates/storage
/v1/affiliates/storage/
/v1/affiliates/tcgplayer/articles
/v1/badges
/v1/badges/
/v1/card-scanning/lookup
/v1/cards/
/v1/cards/cheapest-printings
/v1/cards/tags
/v1/collections
/v1/collections/
/v1/collections/bulk/move-to-trade-binder
/v1/collections/bulk/remove
/v1/collections/bulk/remove-from-trade-binder
/v1/collections/import-deck
/v1/collections/import-file
/v1/collections/import-profile
/v1/collections/search
/v1/collections/search/
/v1/commander/extra-turns
/v1/commander/game-changers
/v1/commander/mass-land-denial
/v1/comments/
/v1/comments/most-recent
/v1/connect/patreon
/v1/connect/patreon/authorize-url
/v1/content/
/v1/content/v2/
/v1/curated-decks
/v1/curated-decks/
/v1/curated-decks/by-user/
/v1/deck-bookmarks/
/v1/deck-folders
/v1/deck-folders/
/v1/decks/
/v1/decks/all/
/v1/decks/bookmarked/search
/v1/end-step/
/v1/episodes
/v1/episodes/
/v1/fingerprints/
/v1/hubs
/v1/hubs/
/v1/moderation/
/v1/moderation/content-patterns
/v1/moderation/content-patterns/
/v1/moderation/content-patterns/preview
/v1/moderation/report/
/v1/moderation/report/user
/v1/notifications/preferences
/v1/packages
/v1/packages/bookmarked/search
/v1/packages/followed/search
/v1/packages/liked/search
/v1/packages/mod-search
/v1/packages/personal/search
/v1/packages/search
/v1/packages/search-alt
/v1/packages/search-sfw
/v1/startup/anonymous
/v1/startup/authenticated
/v1/tests/
/v1/tests/encode-guid/
/v1/tests/error
/v1/tests/exception
/v1/tests/rate-limited
/v1/tests/scryfall
/v1/tests/unauthorized
/v1/trade-binders
/v1/trade-binders/
/v1/user-browsers
/v1/user-preferences
/v1/users/
/v1/users/alt/
/v1/users/blocked
/v1/users/blocked/
/v1/users/collection-visibility
/v1/users/content-preferences
/v1/users/date-of-birth
/v1/users/details/
/v1/users/details/search
/v1/users/follow/
/v1/users/follows
/v1/users/muted
/v1/users/muted/
/v1/users/profile
/v1/users/profile/
/v1/users/profile/background-image
/v1/users/profile/image
/v1/users/unfollow/
/v1/users/view-settings
/v2/account/logout
/v2/account/register
/v2/account/token
/v2/cards/
/v2/cards/details/
/v2/cards/lookup
/v2/cards/named
/v2/cards/search
/v2/cards/search/collection
/v2/cards/search/user
/v2/categories
/v2/cdn/datasource_entries
/v2/cdn/datasources
/v2/cdn/experiments
/v2/cdn/links
/v2/cdn/spaces/me
/v2/cdn/stories
/v2/cdn/strata/search
/v2/cdn/tags
/v2/collectables/
/v2/dashboards/user
/v2/dashboards/user-alt
/v2/decks/
/v2/decks/all/
/v2/decks/author-requests
/v2/decks/followed/search
/v2/decks/liked/search
/v2/decks/mod-search
/v2/decks/personal/search
/v2/decks/remote-preview
/v2/decks/search
/v2/decks/search-alt
/v2/decks/search-sfw
/v2/packages
/v2/packages/
/v2/search
/v2/users/search
/v2/users/search-alt
/v2/users/search-sfw
/v2/users/top
/v2/users/top-alt
/v3/cards/editions/
/v3/cards/named
/v3/cards/rulings/
/v3/decks
/v3/decks/
/v3/decks/all/
/v3/decks/all/alt/
/v3/wishlist
/v4/decks/
```
