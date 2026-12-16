---
'moxfield-api': patch
---

Accept deck version `0` on deck mutations: a newly created deck starts at version `0`, so the previous positive-integer guard rejected valid handles.
