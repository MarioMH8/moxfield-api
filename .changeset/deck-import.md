---
'moxfield-api': minor
---

feat: import decklist text and files

- `MoxfieldApi#decks.importText(internalId, importText, options)` — imports decklist text into an existing deck (`POST /v3/decks/{internalId}/import`). `internalId` is the internal `decks[].id` from `decks.list()`. The answer is the deck after the import, so no second read is needed. Needs `auth`.
- `MoxfieldApi#decks.importFile(internalId, file, options)` — imports a decklist file through `POST /v3/decks/{internalId}/import-file` as `multipart/form-data` (the file travels under the `file` field) with the options as query parameters. Needs `auth`.
- Both accept `pricingProvider`, `replaceAll` (default `false`) and `usePrefPrintings` (default `true`), and throw `UnauthenticatedMoxfieldError` without a session before sending the request.
- New exported types: `DeckImportOptions` and `DeckImportType`.
