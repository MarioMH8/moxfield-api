import { z } from 'zod';

import { DeckListSchema } from '../deck-list';

/**
 * Answer of `PUT /v4/decks/{id}/commanders`: the deck in full, already with
 * the commander board the change left, so the caller does not need a second
 * read to refresh its version.
 */
const DeckCommandersSchema = z.strictObject({
	deck: DeckListSchema,
});

export default DeckCommandersSchema;
