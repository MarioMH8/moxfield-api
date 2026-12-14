import { z } from 'zod';

import { DeletedDeckSchema } from '../deleted-deck';

/**
 * The deleted decks of one user, as `decks.deleted(userName)` reads them.
 */
const DeletedDecksSchema = z.strictObject({
	data: z.array(DeletedDeckSchema),
});

export default DeletedDecksSchema;
