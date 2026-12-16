import { z } from 'zod';

import { CardSchema } from '../card';

/**
 * The answer of the scan lookup: the card the scanner matched and the kind of
 * match Moxfield reported. Only `exact` has been observed; the field is a plain
 * string so a new kind does not need a schema change.
 */
const CardScanSchema = z.strictObject({
	card: CardSchema,
	match: z.string(),
});

export default CardScanSchema;
