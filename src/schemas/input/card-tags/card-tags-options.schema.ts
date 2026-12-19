import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const CardTagsOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	deckId: z
		.string()
		.optional()
		.describe('Internal id of the deck to narrow the tags to; omitted, every tag of the account is listed.'),
	filter: z.string().optional().describe('Case-insensitive substring match on the tag name or card name.'),
	pricingProvider: z.string().optional().describe('Affiliate used to price the tagged cards.'),
});

export default CardTagsOptionsSchema;
