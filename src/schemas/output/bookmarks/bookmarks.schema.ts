import { z } from 'zod';

import { BookmarkSchema } from '../bookmark';

/**
 * One page of the bookmark lists that contain a deck, as `decks.bookmarks()`
 * reads them.
 */
const BookmarksSchema = z.strictObject({
	data: z.array(BookmarkSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default BookmarksSchema;
