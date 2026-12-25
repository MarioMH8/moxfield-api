import { z } from 'zod';

/**
 * Error payload Moxfield puts in a successful JSON body for a few card reads:
 * the card search and the fuzzy name resolver answer HTTP 200 with this shape
 * when nothing matches or the name is ambiguous.
 */
const CardQueryErrorSchema = z.strictObject({
	code: z.string(),
	details: z.string(),
	status: z.number(),
	type: z.string().optional(),
});

export default CardQueryErrorSchema;
