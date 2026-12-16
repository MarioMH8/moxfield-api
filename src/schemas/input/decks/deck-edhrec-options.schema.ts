import { z } from 'zod';

const DeckEdhrecOptionsSchema = z.strictObject({
	excludeLands: z.boolean().optional().describe('Leave the land recommendations out.'),
	forUser: z.boolean().optional().describe('Ask for the viewer own recommendations.'),
	pricingProvider: z.string().optional().describe('Affiliate whose prices Moxfield shows next to suggestions.'),
});

export default DeckEdhrecOptionsSchema;
