---
'moxfield-api': minor
---

feat(users): block, unblock, mute and unmute users

- `users.block(username)` and `users.mute(username)` call the block/mute POST endpoints.
- `users.unblock(id)` and `users.unmute(username)` remove a block by entry id or a mute by name.
- All four require `auth`, reject blank values before sending and resolve with nothing.
