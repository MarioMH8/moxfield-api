---
'moxfield-api': patch
---

test: cover the deck library on the strict entrypoint

- The unit suite now runs the whole library surface (`decks.list()`, the folders, the bookmark lists, the viewer state, the bulk edit text and the four personal searches) against the recorded fixtures on `moxfield-api/strict`.
- The authenticated integration suite (opt-in with `MOXFIELD_AUTH_FILE`) exercises the same reads against the live API, so a payload that drifts from its schema fails there first.
- The API reference moved from `README.md` to `DOCUMENTATION.md`, leaving the README focused on installation, a quick start and contributing. Every endpoint now follows one format: signature, description, explicit **Endpoint**, options table where it takes options, and a runnable example.
