---
'moxfield-api': patch
---

refactor(schemas): move the output schemas to `src/schemas/output`

The output Zod schemas, generated types, date keys and parity guard now live in a dedicated schemas domain instead of next to the API classes. The public package surface is unchanged.
