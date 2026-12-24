---
'moxfield-api': patch
---

test(users): cover the relation reads on strict

- Added strict coverage for `follows`, `blocked`, `muted`, `followers`, `following` and `dashboard` against the recorded fixtures.
- Verified authenticated relation reads fail before sending without a session and invalid pagination/page sizes are rejected.
