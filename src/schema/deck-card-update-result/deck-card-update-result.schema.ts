import { z } from 'zod';

import { CardSchema } from '../card';

/**
 * Answer of `PUT /v2/decks/{id}/cards/{board}/{cardId}`: Moxfield returns the
 * card's metadata under `card` and the recalculated `autoBracket`, not the
 * board card with its quantity and overrides.
 */
const DeckCardUpdateResultSchema = z.strictObject({
	autoBracket: z.number().nullish(),
	card: CardSchema,
});

export default DeckCardUpdateResultSchema;
