---
'moxfield-api': minor
---

feat(mcp): expose public card lookup, detail, price, ruling and search tools

- Card resolution tools: `get_card_by_id`, `get_card_by_set`, `lookup_card`, `get_card_by_name_fuzzy`, `scan_card`.
- Card detail tools: `get_card_details`, `get_card_editions`, `get_cheapest_printings`, `get_card_prices`, `get_card_rulings`.
- Card search tool: `search_cards` with compact card summaries by default and `detail: "full"`/`fields` opt-ins.
