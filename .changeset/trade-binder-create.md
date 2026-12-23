---
'moxfield-api': minor
---

feat(trade-binders): create trade binders

`tradeBinders.create({ name, description, visibility })` posts to `/v1/trade-binders` and returns the new binder. It needs a session, rejects a blank name, has its input contract, fixture, default MSW handler, tests and documentation.
