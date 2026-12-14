import { z } from 'zod';

import { DeckFolderSchema } from '../deck-folder';

/**
 * One page of the deck folders of the signed-in account, with the same
 * pagination metadata as the other paginated helpers.
 */
const DeckFolderListSchema = z.strictObject({
	data: z.array(DeckFolderSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default DeckFolderListSchema;
