---
'moxfield-api': patch
---

test(posts): cover the whole post surface on strict

- Added strict coverage for create, get, replies, like, unlike, repost, unrepost, delete and metadata.
- Verified multipart creation, invalid input rejection, 404 mapping and the auth requirement on mutations.
