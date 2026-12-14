import { z } from 'zod';

import { BookmarkSchema } from '../bookmark';

/**
 * The bookmark lists that contain one deck, as `decks.bookmarks()` reads them.
 */
const BookmarksSchema = z.strictObject({
	data: z.array(BookmarkSchema),
});

export default BookmarksSchema;
