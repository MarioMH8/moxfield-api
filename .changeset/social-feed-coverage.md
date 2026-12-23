---
'moxfield-api': patch
---

test(social): cover the social host and feed reads on strict

- Added strict coverage for notifications, unread count, timeline and deck feed.
- Verified notifications stay on `api2.moxfield.com` while the timeline and deck feed use the shared `social-base-url` constant.
