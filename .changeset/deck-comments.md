---
'moxfield-api': minor
---

feat: comment on decks and react to comments

- `MoxfieldApi#decks.addComment(publicId, text)` — adds a comment to a public deck (`POST /v1/decks/all/{publicId}/comments`) and returns the new comment.
- New `MoxfieldApi#comments` class: `edit(commentId, text)`, `delete(commentId, options)`, `reply(commentId, text)`, `like(commentId)` and `unlike(commentId)` over `/v1/comments/{commentId}...`. Every call needs `auth`.
- New exported type: `CommentDeleteOptions`.
