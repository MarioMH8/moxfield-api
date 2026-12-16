---
'moxfield-api': minor
---

feat(mcp): expose authenticated deck card, commander and override tools

- Card tools: `add_card`, `update_card`, `remove_card`, `move_card`, `set_commanders`, `set_companion`, `unset_companion`.
- Printing tools: `set_finish`, `set_edition`, `use_cheapest`, `use_cheapest_card`, `use_preferred`.
- Override tools: `set_*_override`/`unset_*_override` pairs for CMC, mana cost, primary type and color identity, plus `include_color`/`exclude_color`.
- Results project embedded board cards and cards to compact summaries while keeping brackets and deck handles; destructive `remove_card`/`unset_companion` carry hints.
