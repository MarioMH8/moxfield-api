---
'moxfield-api': minor
---

feat: read the organisation around a deck

- `MoxfieldApi#decks.bookmarks(internalId)` — lists the bookmark lists that contain one deck (`GET /v2/decks/all/{internalId}/bookmarks`). Each list carries its `id`, `name` and `deckCount`.
- `MoxfieldApi#decks.viewer(publicId)` — reads what the signed-in viewer may do with one deck (`GET /v2/decks/all/{publicId}/viewer`): `isOwner`, `canEdit` and `canComment`.
- `MoxfieldApi#decks.bulkEdit(internalId)` — reads the editable boards of one deck (`GET /v2/decks/{internalId}/bulk-edit`) in the same `boards` shape `deckList.findById()` exposes.
- Every one of them needs `auth`; without a session they throw `UnauthenticatedMoxfieldError`, and an empty identifier throws a `TypeError` before the request.
- New exported types: `BookmarkType`, `BookmarksType`, `DeckViewerType` and `DeckBulkEditType`.
