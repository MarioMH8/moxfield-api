![banner.png](.idea%2Fbanner.png)

<h1 align="center">
  moxfield-api
</h1>

<p align="center">
  A JavaScript library for <a href='https://moxfield.com' target='_blank'>moxfield.com</a> written in TypeScript.
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/moxfield-api" rel="nofollow">
        <img src="https://img.shields.io/npm/v/moxfield-api?style=flat-square" alt="npm" style="max-width: 100%;">
    </a>
    <a href="https://github.com/MarioMH8/moxfield-api">
        <img src="https://img.shields.io/github/issues/mariomh8/moxfield-api?style=flat-square" alt="GitHub issues" style="max-width: 100%;">
    </a>
</p>

## Table of Contents

- [Installation](#installation)
- [Documentation](#documentation)
- [Contributing](#contributing)

## Installation

```bash
npm install --save moxfield-api
```

**Using bun**

```bash
bun add moxfield-api
```

The default entrypoint has no dependencies. To validate every response against
the published types, install the optional `zod` peer and import
`moxfield-api/strict`:

```bash
npm install --save moxfield-api zod
```

```typescript
import MoxfieldApi from 'moxfield-api/strict';

const api = new MoxfieldApi();
```

The same optional `zod` peer also backs `moxfield-api/schemas`, which exports
the input and output Zod schemas and their generated types:

```typescript
import { DeckCreateOptionsSchema, DeckListSchema } from 'moxfield-api/schemas';

const creation = DeckCreateOptionsSchema.safeParse({ format: 'commander', name: 'Deck', visibility: 'public' });
const response = DeckListSchema.safeParse({});
```

Both API entrypoints expose the same API; see [Entrypoints](./DOCUMENTATION.md#entrypoints).

## MCP server

The package also ships the `moxfield-api-mcp` binary, an MCP server over stdio
built on `@modelcontextprotocol/server` and the optional `node-tls-client` peer
(Node `>=20`). It rate-limits requests by default; pass `--auth-file` for a
session and `--proxy` (or `MOXFIELD_PROXY_URL`) when a proxy is required. The MCP binary uses `node-tls-client` because Cloudflare rejects
the Node `fetch` TLS fingerprint; if the peer is missing it exits with an
actionable message instead of falling back to `fetch`. Both packages are
optional peers so library consumers do not pay for the MCP SDK:

```json
{
  "command": "npx",
  "args": [
    "-y",
    "-p",
    "moxfield-api",
    "-p",
    "@modelcontextprotocol/server",
    "-p",
    "node-tls-client",
    "moxfield-api-mcp"
  ]
}
```

## Documentation

The library is ESM-only:

```typescript
import MoxfieldApi from 'moxfield-api';

const api = new MoxfieldApi();

const deck = await api.deckList.findById('oEWXWHM5eEGMmopExLWRCA');
```

Read the [full documentation](./DOCUMENTATION.md) for every module, the
authenticated session flow, the deck library, curated lists and the custom
transport for running outside a browser.

Curated lists (formerly bookmarks) are available through `api.curatedDecks`:
`list()`, `byUser()`, `get()`, `decks()`, `viewer()`, `create()`, `update()`,
`delete()`, `addDeck()`, `removeDeck()`, `like()` and `unlike()`. Episodes and
other creator/editorial or admin surfaces remain out of scope.

## Contributing

This project uses [Bun](https://bun.sh) as a runtime, test runner and bundler.

Thanks for wanting to help out! Here's the setup you'll have to do:

Clone the project

```bash
git clone [EMAIL]:MarioMH8/moxfield-api.git
```

Go to the project directory

```bash
cd moxfield-api
```

Install dependencies

```bash
bun install
```

Compile the project

```bash
bun run build
```

You can read the full [contribution](./CONTRIBUTING.md) guidelines.

## MIT License

[Copyright 2021-2026 MarioMH](./LICENSE)
