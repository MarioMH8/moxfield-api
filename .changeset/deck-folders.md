---
'moxfield-api': minor
---

feat: add the deck folder list

- `MoxfieldApi#decks.folders()` — lists the folders of the signed-in account (`GET /v1/deck-folders`) with pagination (`pageNumber`, `pageSize`, `totalPages`, `totalResults`) and a case-insensitive `filter`. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError`.
- Each folder carries its `id`, the full path in `name` (`Commander/Precons`) and the timestamps Moxfield reports (`createdAtUtc`, `lastUpdatedAtUtc`).
- New exported types: `DeckFolderType`, `DeckFolderListType` and `DeckFoldersOptions`.
