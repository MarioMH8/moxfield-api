import { z } from 'zod';

import { FinishSchema } from '../finish';

/**
 * Answer of `POST /v2/decks/{id}/cards/{cardId}/finish`: the finish the card
 * now carries and the flags that follow from it.
 */
const DeckCardFinishResultSchema = z.strictObject({
	cardId: z.string(),
	finish: FinishSchema,
	isAlter: z.boolean(),
	isFoil: z.boolean(),
	isProxy: z.boolean(),
});

export default DeckCardFinishResultSchema;
