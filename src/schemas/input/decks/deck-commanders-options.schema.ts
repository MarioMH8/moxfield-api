import { z } from 'zod';

const DeckCommandersOptionsSchema = z.strictObject({
	commanderCardId: z.string().optional().describe('Printing id of the commander.'),
	commanderSignatureSpellCardId: z
		.string()
		.optional()
		.describe('Signature spell of the commander, for oathbreaker decks.'),
	partnerCardId: z.string().optional().describe('Printing id of the partner commander.'),
	partnerSignatureSpellCardId: z
		.string()
		.optional()
		.describe('Signature spell of the partner, for oathbreaker decks.'),
});

export default DeckCommandersOptionsSchema;
