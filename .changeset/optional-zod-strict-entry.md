---
'moxfield-api': major
---

feat!: make zod and response validation optional behind `moxfield-api/strict`

The package no longer depends on `zod` or `zod-fetch`. Responses are parsed from
JSON and cast to the published types; the same API is also exported from
`moxfield-api/strict`, where every response is validated against its zod schema.
`zod` is now an optional peer dependency and `dependencies` is empty.

- **New entrypoint** `moxfield-api/strict`: same class, same methods, same types;
  a malformed payload throws a `ZodError` instead of being cast.
- **`zod` is optional**: `moxfield-api` works with no validation library
  installed. Its declaration file no longer imports `zod`, so consumers without
  the package installed can typecheck and run the default entrypoint
  (`dist/moxfield-api.d.mts` drops from 215 KB to 32 KB).
- **`zod-fetch` is removed**: the strict entrypoint inlines the single
  `schema.parse(await fetcher(...))` call.
- **`moxfield-api/strict` validates the schemas as written**: unknown fields and
  unknown enum values (board types, set types, rarities, finishes, visibility,
  colours, legality formats) are rejected with a `ZodError`. Tolerance lives in
  the default entrypoint, which validates nothing. There is no
  `NODE_ENV`-dependent mode any more: the same payload passes or fails
  regardless of the consumer's environment. When Moxfield adds a field,
  `/strict` fails until the schema models it; the integration suite is where
  that fires first.
- **`isTest`, `testStrict` and `testRelaxed` leave the runtime path**: a
  published package cannot change its validation based on somebody else's
  `NODE_ENV`, and `/strict` used to accept any string where the type promised a
  union.
- **Schemas are no longer exported**: `*Schema` values leave the public API. Only
  the response types, the error classes and the API classes remain. Import them
  from `moxfield-api/strict` if you need to validate payloads yourself — that is
  no longer possible through the package.
- **Types are generated from the schemas** and are independent from `zod`:
  `bun run types:generate` rewrites `src/schema/**/*.types.ts` and CI fails when
  they are out of date. `DeckListType` and friends are now literal types that
  reference each other by name instead of `z.infer`.
- **The strict suite found real drift**: `viewSettings.collectionStyle` is now
  part of `ViewSettingsType`, so a real deck keeps validating against its schema.
- **Request-side validation no longer throws `ZodError`**: invalid arguments
  (empty query, empty comment id, empty user name, unsupported export format,
  unknown sort direction, short user filter, out-of-range `pageNumber` or
  `pageSize`) throw a `TypeError` before any request is made.

Dates stay `Date` in both entrypoints: the default entrypoint rebuilds the
timestamp keys (`createdAtUtc`, `lastUpdatedAtUtc`, `updatedAtUtc`,
`userSinceUtc`, `released_at`) inside `JSON.parse`, and the strict one uses
`z.coerce.date()`. `bookmarkCount` is still coerced with `z.coerce.number()` in
the strict entrypoint, so a string payload is accepted there but not in the
default one.

Breaking changes: the default entrypoint no longer validates responses,
`*Schema` values are no longer importable from the package, and the strict
entrypoint now rejects fields and enum values it does not model.
