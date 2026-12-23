---
'moxfield-api': patch
---

test(users): cover relation writes on strict

- Added strict coverage for follow, unfollow, block, unblock, mute and unmute with their method/URL and empty answers.
- Verified authenticated mutations fail before sending without a session and reject blank parameters.
