import { z } from 'zod';

import { CardSchema } from '../card';
import { FinishSchema } from '../finish';

/**
 * One preferred printing of the signed-in account: the card, the printing id
 * and finish the account prefers, and the timestamps of the preference.
 */
const PreferredPrintingSchema = z.strictObject({
	card: CardSchema,
	cardId: z.string(),
	createdAtUtc: z.coerce.date(),
	finish: FinishSchema,
	lastUpdatedAtUtc: z.coerce.date(),
	uniqueCardId: z.string(),
});

export default PreferredPrintingSchema;
