---
'moxfield-api': minor
---

feat(schemas): define Zod input schemas and unify generated types

Public input options now come from Zod schemas under `src/schemas/input/` instead of hand-written interfaces in `src/api/`. The type generator covers input and output schemas, writes a single type barrel and parity guard, and preserves the existing public option type names.
