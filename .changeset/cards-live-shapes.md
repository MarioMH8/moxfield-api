---
'moxfield-api': patch
---

Fix the live card reads: `cards.named()` maps Moxfield's `200` `null` and not-found bodies to `NotFoundMoxfieldError`, `cards.search()` maps its `200` `not_found` body to `NotFoundMoxfieldError`, and `CardEditionType` accepts the optional `frame_effects` field.
