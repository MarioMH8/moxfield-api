---
'moxfield-api': minor
---

feat: create decks

- `MoxfieldApi#decks.create(options)` — creates a deck (`POST /v3/decks`) with the deck editor's payload: the required `name`, `format` and `visibility`, plus the commander and partner printings, the signature spells, the folder, the pricing provider and the initial decklist text. `undefined` optional fields are left out of the body.
- The answer is a new `DeckCreateType`: the `publicId` of the new deck, the new deck itself (`deck`), `totalImportedCount`, the cards per board (`boardSummary.boardCounts`) and the lines that could not be resolved (`errors`).
- Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.
- New exported types: `DeckCreateOptions` and `DeckCreateType`.
