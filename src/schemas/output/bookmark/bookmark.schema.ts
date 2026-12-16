import { z } from 'zod';

import { AuthorSchema } from '../author';
import { VisibilitySchema } from '../visibility';

/**
 * One bookmark list (Moxfield calls it a "list") that contains a deck.
 * `deckCount` is how many decks live in it; the rest is the list metadata the
 * bookmarks page shows.
 */
const BookmarkSchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	createdByUser: AuthorSchema,
	deckCount: z.number(),
	description: z.string(),
	id: z.string(),
	lastUpdatedAtUtc: z.coerce.date(),
	likeCount: z.number(),
	name: z.string(),
	visibility: VisibilitySchema,
});

export default BookmarkSchema;
