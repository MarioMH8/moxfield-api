---
'moxfield-api': minor
---

feat(strict): validate inputs before requests in `moxfield-api/strict`

`moxfield-api/strict` now validates every method's positional arguments and options against the shared Zod input contracts before sending a request. Existing defensive `TypeError`/`RangeError` checks are preserved; schema-only validation failures throw `ZodError`. The default entrypoint remains permissive and zod-free.
