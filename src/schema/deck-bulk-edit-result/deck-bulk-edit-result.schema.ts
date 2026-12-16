import { z } from 'zod';

import { DeckListSchema } from '../deck-list';

/**
 * Answer of `decks.saveBoards()` (`PUT /v3/decks/{publicId}/bulk-edit`).
 * `isSuccessful` says whether Moxfield applied the decklist text; when it did,
 * `deck` carries the updated deck the editor stores next.
 */
const DeckBulkEditResultSchema = z.strictObject({
	deck: DeckListSchema.nullish(),
	isSuccessful: z.boolean(),
});

export default DeckBulkEditResultSchema;
