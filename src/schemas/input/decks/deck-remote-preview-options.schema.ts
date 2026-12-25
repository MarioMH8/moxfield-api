import { z } from 'zod';

const DeckRemotePreviewOptionsSchema = z.strictObject({
	pricingProvider: z
		.string()
		.optional()
		.describe('Affiliate used to price the preview; Moxfield picks its default when omitted.'),
});

export default DeckRemotePreviewOptionsSchema;
