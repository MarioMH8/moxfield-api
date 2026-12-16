---
'moxfield-api': minor
---

feat: manage deck co-authors and their requests

- `MoxfieldApi#decks.authorRequests()` — lists pending co-author requests (`GET /v2/decks/author-requests`), each with the `deck` and the `user`.
- `MoxfieldApi#decks.requestAuthor(deck, userName)` — sends a co-author request and returns the invited author.
- `MoxfieldApi#decks.acceptAuthorRequest(internalId)` / `rejectAuthorRequest(internalId)` / `removeAuthor(deck, userName)` / `allowEditing(deck)` — manage the pending request and the deck's authors.
- New exported types: `DeckAuthorRequestType`, `DeckAuthorRequestsType`.
