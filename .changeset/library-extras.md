---
'moxfield-api': minor
---

feat: read the organisation around a deck

- `MoxfieldApi#decks.bookmarks(internalId)` — lists one page of the bookmark lists that contain one deck (`GET /v2/decks/all/{internalId}/bookmarks`). Each list carries its `id`, `name`, `description`, `deckCount`, `visibility`, owner and timestamps.
- `MoxfieldApi#decks.viewer(publicId)` — reads the signed-in viewer's state for one deck (`GET /v2/decks/all/{publicId}/viewer`): `isOwner`, `isLiked`, `isPinned`, `isBookmarked` plus the `tags`, `preferredPrintings` and `collection` records.
- `MoxfieldApi#decks.bulkEdit(publicId)` — reads the bulk edit view of one deck (`GET /v2/decks/{publicId}/bulk-edit`): the decklist text of each board plus the printing flags.
- Every one of them needs `auth`; without a session they throw `UnauthenticatedMoxfieldError`, and an empty identifier throws a `TypeError` before the request.
- New exported types: `BookmarkType`, `BookmarksType`, `DeckViewerType` and `DeckBulkEditType`.
