import { z } from 'zod';

import { CardSchema } from '../card';
import { FinishSchema } from '../finish';

/**
 * Answer of `PUT /v2/decks/{id}/cards/{cardId}/edition`: the new printing
 * under `card` and the finish and flags the board card keeps.
 */
const DeckCardEditionResultSchema = z.strictObject({
	card: CardSchema,
	finish: FinishSchema,
	isAlter: z.boolean(),
	isFoil: z.boolean(),
	isProxy: z.boolean(),
});

export default DeckCardEditionResultSchema;
