---
'moxfield-api': minor
---

feat: clone and preview remote decks

- `MoxfieldApi#decks.clone(publicId, options)` — clones a public deck into the signed-in account (`POST /v2/decks/{publicId}/clone`). The clone takes its own `name`; `includePrimer` and `includeTags` default to `false`. The answer carries the clone's `id` and `publicId`; the full deck is read with `deckList.findById(clone.publicId)`. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.
- `MoxfieldApi#decks.remotePreview(remoteUrl, options)` — reads a deck hosted on a site Moxfield imports from (Archidekt) through `POST /v2/decks/remote-preview` and returns its decklist text per board, its commander, the provider and the unresolved lines. It writes nothing, so it works without a session.
- New exported types: `DeckCloneOptions`, `DeckCloneResultType`, `DeckRemotePreviewOptions` and `DeckRemotePreviewType`.
