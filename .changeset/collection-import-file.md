---
'moxfield-api': minor
---

feat(collection): import collection files

`collection.importFile(file, options)` posts multipart form data to `/v1/collections/import-file`, keeps the `File` name or defaults to `collection.txt`, and sends the shared import query options. It needs a session, has its input contract, default MSW handler, tests and documentation.
