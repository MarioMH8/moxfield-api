---
'moxfield-api': minor
---

feat(mcp): expose authenticated organization and co-author tools

- Library tools: `pin_deck`, `unpin_deck`, `reorder_pinned_decks`, `bookmark_deck`, `unbookmark_deck`, `create_folder`, `update_folder`, `delete_folder`, `add_deck_to_folder`, `remove_deck_from_folder`.
- Co-author tools: `list_author_requests`, `request_deck_author`, `accept_author_request`, `reject_author_request`, `remove_deck_author`, `allow_deck_editing`.
- `list_author_requests` returns compact deck and user summaries with `detail: "full"`/`fields` opt-ins; destructive folder/bookmark/author calls carry hints.
