---
'moxfield-api': patch
---

fix(collection): accept search pages without `totals`

Moxfield omits the grouped `totals` object on some empty collection search pages (for example a `notes` filter with no matches or an out-of-range page), while keeping the top-level per-rarity totals. `collection.search()` and `collection.searchPublic()` now type `totals` as optional so `moxfield-api/strict` accepts those live pages.
