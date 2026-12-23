import { z } from 'zod';

import { CardSchema } from '../card';
import { FinishSchema } from '../finish';

/**
 * One preferred printing of the signed-in account: the card, the finish the
 * account prefers for it and the id the write methods take.
 */
const PreferredPrintingSchema = z.strictObject({
	card: CardSchema,
	finish: FinishSchema,
	uniqueCardId: z.string(),
});

export default PreferredPrintingSchema;
