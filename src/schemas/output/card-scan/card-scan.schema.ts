import { z } from 'zod';

import { CardSchema } from '../card';

/**
 * The answer of the scan lookup: the card Moxfield resolved and how the
 * scanner locator matched it.
 *
 * - `exact`: the name resolved and, when set and collector number were sent,
 *   both matched; a name-only lookup is also `exact`.
 * - `set`: the set matched but the collector number was missing or did not
 *   match, so Moxfield answers one printing of that set.
 * - `fallback`: the set or collector number did not apply, so Moxfield answers
 *   its default printing.
 */
const CardScanMatchSchema = z.union([z.literal('exact'), z.literal('set'), z.literal('fallback')]);

const CardScanSchema = z.strictObject({
	card: CardSchema,
	match: CardScanMatchSchema,
});

export default CardScanSchema;
