import { z } from 'zod';

import { testStrict } from '../../helpers';
import { UserSummarySchema } from '../user-summary';

/**
 * The deck primer: the long-form markdown written by the deck author.
 * `content` is empty when the deck has no primer. `lastUpdatedByUser` was
 * present in every recorded payload (even for decks without primer content),
 * so it is typed as non-nullable.
 */
const DeckPrimerSchema = testStrict(
	z.object({
		content: z.string(),
		lastUpdatedAtUtc: z.coerce.date(),
		lastUpdatedByUser: UserSummarySchema,
	})
);

export default DeckPrimerSchema;
