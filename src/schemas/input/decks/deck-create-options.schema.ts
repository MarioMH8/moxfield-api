import { z } from 'zod';

import VisibilitySchema from '../../output/visibility/visibility.schema';
import { nonEmptyString } from '../internal';

const DeckCreateOptionsSchema = z.strictObject({
	commanderCardId: z.string().optional().describe('Printing id of the commander, not its uniqueCardId.'),
	commanderSignatureSpellCardId: z
		.string()
		.optional()
		.describe('Signature spell printing of the commander, for oathbreaker decks.'),
	deckFolderId: z.string().optional().describe('Folder that receives the deck.'),
	format: nonEmptyString.describe('Moxfield format identifier, for example commander or modern.'),
	importText: z.string().optional().describe('Decklist text imported into the new deck.'),
	mainboard: z.string().optional().describe('Initial mainboard decklist text.'),
	maybeboard: z.string().optional().describe('Initial maybeboard decklist text.'),
	name: nonEmptyString.describe('Name of the new deck; trimmed and required.'),
	partnerCardId: z.string().optional().describe('Partner commander printing id.'),
	partnerSignatureSpellCardId: z.string().optional().describe('Partner signature spell printing id.'),
	pricingProvider: z.string().optional().describe('Affiliate pricing provider.'),
	setId: z.string().optional().describe('Set id.'),
	sideboard: z.string().optional().describe('Initial sideboard decklist text.'),
	usePrefPrintings: z.boolean().optional().describe('Resolve cards with preferred printings.'),
	visibility: VisibilitySchema.describe('Deck visibility.'),
});

export default DeckCreateOptionsSchema;
