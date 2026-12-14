import { z } from 'zod';

/**
 * One bookmark list (Moxfield calls it a "list") that contains a deck.
 * `deckCount` is how many decks live in it.
 */
const BookmarkSchema = z.strictObject({
	deckCount: z.number(),
	id: z.string(),
	name: z.string(),
});

export default BookmarkSchema;
