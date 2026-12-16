import { z } from 'zod';

const DeckImportOptionsSchema = z.strictObject({
	pricingProvider: z.string().optional().describe('Affiliate used to price the imported cards.'),
	replaceAll: z.boolean().optional().describe('Replace every board instead of appending (default false).'),
	usePrefPrintings: z.boolean().optional().describe('Resolve the cards with preferred printings (default true).'),
});

export default DeckImportOptionsSchema;
