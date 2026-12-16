---
'moxfield-api': minor
---

feat: manage card tags and recent tag suggestions

- `MoxfieldApi#decks.setCardTags(deck, cardId, tags)` — replaces the tags of one board card (`PUT /v2/decks/{id}/cards/{cardId}/tags`) with the deck's `X-Public-Deck-ID` and `X-Deck-Version` headers. The answer is the list of tags the card now carries.
- `MoxfieldApi#tags.list(options)` — lists one page of the account's card tags (`GET /card-tags`), filterable by deck, name and pricing provider.
- `MoxfieldApi#tags.update(id, options)`, `rename(oldName, newName)`, `delete(id, options)`, `deleteAll()`, `deleteGlobal()` and `deleteDeck(internalId)` manage the tags; every call needs `auth`.
- `MoxfieldApi#tags.recentCardTags()` and `recentDeckTags(internalId)` read the most recent tag names (`GET /v1/cards/tags`, `GET /v1/decks/{id}/tags`).
- New exported types: `CardTagType`, `CardTagDeckType`, `CardTagPageType`, `CardTagNamesType`, `RecentTagsType`, `CardTagsOptions`, `CardTagUpdateOptions`, `CardTagDeleteOptions` and `DeckCardTagsOptions`.
