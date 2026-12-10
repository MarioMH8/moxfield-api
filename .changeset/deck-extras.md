---
'moxfield-api': minor
---

feat: add deck comments, history, card filter and primer

- `MoxfieldApi#deckList.comments(idOrUrl, options)` — paginated deck comments with `replyCount` inline replies, `sortDirection` and recursive `DeckCommentType.replies`.
- `MoxfieldApi#deckList.replies(commentId, options)` — paginated replies to a single comment.
- `MoxfieldApi#deckList.history(idOrUrl, options)` — paginated deck change history with `boardFilter`, signed `quantityDelta`, timestamps and a full `CardType` per entry.
- `MoxfieldApi#deckList.filter(idOrUrl, query)` — Scryfall-style in-deck card filter returning the matching card ids as a bare `string[]`; empty queries are rejected client-side.
- `MoxfieldApi#deckList.primer(idOrUrl)` — deck primer markdown, `lastUpdatedAtUtc` and `lastUpdatedByUser`; the deck is resolved first because the endpoint is keyed by the internal deck id, so each call costs two requests.
- New exported types: `DeckCommentType`, `DeckCommentsType`, `DeckHistoryItemType`, `DeckHistoryType`, `DeckPrimerType`, `DeckCardFilterType`, plus the matching schemas and option types.
