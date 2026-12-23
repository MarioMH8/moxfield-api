---
'moxfield-api': patch
---

docs(account): document the typed account context preferences

- `AccountContextType` already exposes `refresh.preferences` (`AccountPreferencesType`), `refresh.view_settings` (`AccountViewSettingsType`), `refresh.collectionVisibility` (`VisibilityType`) and `refresh.mature_content_pref`; the documentation and schema tests now state that contract explicitly and reject unknown preference and view-setting flags.
