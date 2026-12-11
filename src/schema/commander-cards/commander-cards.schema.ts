import { z } from 'zod';

import { testStrict } from '../../helpers';
import { CardSchema } from '../card';

/**
 * Commander bracket card lists. Moxfield keys the record by `uniqueCardId`;
 * the public helpers convert it to a `CardType[]`.
 */
const CommanderCardsSchema = z.object({
	cards: z.record(z.string(), CardSchema),
});

export default testStrict(CommanderCardsSchema);
