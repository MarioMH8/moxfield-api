---
'moxfield-api': minor
---

feat(collection): download the collection from the legacy host

`collection.download()` fetches `https://api.moxfield.com/v1/collections/download` and returns the body verbatim. The reader validates the `api.moxfield.com` host and accepts only plain text, CSV or binary responses, so an HTML challenge fails with `MoxfieldError`. The method needs a session and has a fixture, default MSW handler, tests and documentation.
