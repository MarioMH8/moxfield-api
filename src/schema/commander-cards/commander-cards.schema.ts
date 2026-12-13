import { z } from 'zod';

import { CardSchema } from '../card';

/**
 * Commander bracket card lists. Moxfield keys the record by `uniqueCardId`;
 * the public helpers convert it to a `CardType[]`.
 */
const CommanderCardsSchema = z.strictObject({
	cards: z.record(z.string(), CardSchema),
});

export default CommanderCardsSchema;
