---
'moxfield-api': major
---

feat(mcp): persist the MCP auth session file and remove the login CLI

- The `moxfield-api-mcp` binary reads a JSON session file from `MOXFIELD_AUTH_FILE`, `--auth-file <path>` or the platform config path, validates `refreshToken`/`userId`, and starts in public mode when the file does not exist. Invalid files fail fast without printing token values.
- The rotated refresh token reported by `onRefresh` is written back atomically with mode `0600`, preserving the other fields of the file.
- **Breaking:** the `moxfield-api login` binary, its `login` script, the `src/login` implementation and tests, and the optional `playwright-core` peer are removed. Capture the session manually from browser DevTools as documented in `DOCUMENTATION.md`; the auth file format is unchanged.
