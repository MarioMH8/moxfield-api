---
'moxfield-api': minor
---

feat(mcp): expose authenticated social, comment and card-tag tools

- Deck social tools: `like_deck`, `unlike_deck`, `add_deck_comment` (compact comment summary).
- Comment tools: `edit_comment`, `delete_comment`, `reply_to_comment`, `like_comment`, `unlike_comment`.
- Card-tag tools: `list_card_tags` (compact card/deck summaries, `detail: "full"`/`fields` opt-ins), `update_card_tag`, `delete_card_tag`, `rename_card_tags`, `delete_all_card_tags`, `delete_global_card_tags`, `delete_deck_card_tags`, `recent_card_tags`, `recent_deck_tags`.
- Destructive tag/comment tools carry destructive hints.
