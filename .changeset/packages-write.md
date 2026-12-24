---
'moxfield-api': minor
---

feat(packages): create, apply and pin packages with MCP write tools

- Added `packages.create(options)`, `packages.apply(publicId, deckPublicId)`, `packages.pin()`, `packages.unpin()` and `packages.reorderPins()`.
- Added strict input contracts, tests and the `create_package`, `apply_package`, `pin_package`, `unpin_package` and `reorder_pinned_packages` MCP tools.
