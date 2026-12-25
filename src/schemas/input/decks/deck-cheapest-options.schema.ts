import { z } from 'zod';

const DeckCheapestOptionsSchema = z.strictObject({
	pricingProvider: z
		.string()
		.optional()
		.describe('Affiliate whose prices are read; Moxfield picks its default when omitted.'),
});

export default DeckCheapestOptionsSchema;
