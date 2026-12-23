---
'moxfield-api': minor
---

feat(mcp): expose notification preference tools

- `get_notification_preferences` reads the signed-in account notification delivery preferences with the shared contract.
- The tool requires the auth file and converts Moxfield errors into typed tool errors.
