import { z } from 'zod';

import { DeckSearchItemSchema } from '../deck-search-item';

/**
 * One deleted deck of a user's library. It is the same summary the deck search
 * returns, with `visibility` set to `deleted` and the moment Moxfield moved it
 * out of the library.
 */
const DeletedDeckSchema = z.strictObject({
	...DeckSearchItemSchema.shape,
	deletedAtUtc: z.coerce.date(),
	visibility: z.literal('deleted'),
});

export default DeletedDeckSchema;
