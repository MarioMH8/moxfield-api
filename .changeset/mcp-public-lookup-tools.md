---
'moxfield-api': minor
---

feat(mcp): expose public lookup tools

- User tools: `get_user`, `search_users`, `get_top_users`.
- Card tools: `find_cards_by_name`, `find_first_card_by_name`; cards are compact summaries by default and `detail: "full"`/`fields` opt into raw data.
- Commander bracket tools: `list_commander_game_changers`, `list_commander_extra_turns`, `list_commander_mass_land_denial`.
- Deck utilities: `preview_remote_deck` and `get_deck_edhrec` with compact EDHREC card recommendations.
