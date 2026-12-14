---
'moxfield-api': patch
---

test: cover deck creation on the strict entrypoint

- The unit suite now runs the whole creation surface (`decks.create()`, `clone()`, `remotePreview()`, `importText()` and `importFile()`) against the recorded fixtures on `moxfield-api/strict`.
- The creation fixtures are recorded or derived from the deck editor's own requests, and the mutations stay out of the live integration suite on purpose: the opt-in suite runs against a real account and creating decks there would write data.
