---
'moxfield-api': minor
---

feat(schemas): expose input and output schemas through `moxfield-api/schemas`

Add a third public entrypoint built as an independent bundle from `src/schemas.ts`. It exports the input and output Zod schemas and their types and requires the optional `zod` peer; the default entrypoint remains zod-free and its declaration file stays import-free.
