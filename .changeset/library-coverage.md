---
'moxfield-api': patch
---

test: cover the deck library on the strict entrypoint

- The unit suite now runs the whole library surface (`decks.list()`, the folders, the deleted decks, the bookmark lists, the viewer permissions, the bulk edit boards and the four personal searches) against the recorded fixtures on `moxfield-api/strict`.
- The authenticated integration suite (opt-in with `MOXFIELD_AUTH_FILE`) exercises the same reads against the live API, so a payload that drifts from its schema fails there first.
- The README documents the library reads in one table, with the endpoint and return type of each one.
