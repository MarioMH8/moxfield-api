import { z } from 'zod';

import BoardTypeSchema from '../../output/board-type/board-type.schema';

const DeckSaveBoardsOptionsSchema = z.strictObject({
	allowMultiplePrintings: z.boolean().optional().describe('Allow resolving a card to more than one printing.'),
	boards: z
		.partialRecord(BoardTypeSchema, z.string())
		.describe(
			'Decklist text keyed by board, exactly as decks.bulkEdit() returns it; an empty string clears that board.'
		),
	ignoreFlavorNames: z
		.boolean()
		.optional()
		.describe('Ignore flavor names when resolving card lines (default false).'),
	pricingProvider: z.string().optional().describe('Affiliate whose prices Moxfield uses (default cardMarket).'),
	usePrefPrintings: z.boolean().optional().describe('Resolve cards with preferred printings (default true).'),
});

export default DeckSaveBoardsOptionsSchema;
