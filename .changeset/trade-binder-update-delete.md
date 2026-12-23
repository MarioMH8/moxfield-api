---
'moxfield-api': minor
---

feat(trade-binders): update and delete trade binders

`tradeBinders.update(id, { name, description, visibility })` edits a binder through `/v1/trade-binders/{id}` and returns the updated binder, and `tradeBinders.delete(id, { deleteCards })` deletes it with the optional query flag. Both need a session, reject invalid or empty input, have their input contracts, default MSW handlers, tests and documentation.
