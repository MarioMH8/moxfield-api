import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const CardTagDeleteOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	deckId: z
		.string()
		.optional()
		.describe('Internal id of the deck whose tag is deleted; omitted, Moxfield finds it from the tag.'),
	filter: z
		.string()
		.optional()
		.describe('Case-insensitive substring match on the tag name, to keep the page the caller was looking at.'),
	filterDeckId: z.string().optional().describe('Internal id of the deck the caller was filtering the list by.'),
	pricingProvider: z.string().optional().describe('Affiliate used to price the tagged cards.'),
});

export default CardTagDeleteOptionsSchema;
