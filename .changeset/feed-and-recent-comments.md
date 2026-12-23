---
'moxfield-api': minor
---

feat(feed): read the timeline and deck feeds and recent comments

- `feed.timeline(options)` reads the signed-in home timeline from `social-api.moxfield.com` and requires `auth`.
- `feed.deck(publicId, options)` reads a public deck's post feed without a session.
- `GET /v1/comments/most-recent` is left out: live probing with a normal authenticated session returns `401`, so it is treated as a moderator-only endpoint.
