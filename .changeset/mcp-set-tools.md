---
'moxfield-api': minor
---

feat(mcp): expose set tools

Add the public set tools `list_sets`, `list_upcoming_sets` and `get_set`. Set records and the cards of `get_set` return compact projections by default, with `detail: "full"` and top-level `fields` opting into raw data.
