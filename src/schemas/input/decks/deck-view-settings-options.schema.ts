import { z } from 'zod';

const DeckViewSettingsOptionsSchema = z.strictObject({
	collectionStyle: z.string().describe('How the deck shows card collections.'),
	foilMode: z.string().describe('Foil display mode of the deck editor.'),
	groupBy: z.string().describe('How the cards are grouped in the deck editor.'),
	ignoreAuthorOverrides: z.boolean().describe('Ignore the author view settings the deck carries.'),
	sortBy: z.string().describe('Order of the cards in the deck editor.'),
	useMana: z.boolean().describe('Show mana costs next to the cards.'),
	usePrice: z.boolean().describe('Show prices next to the cards.'),
	useSet: z.boolean().describe('Show set names next to the cards.'),
	viewMode: z.string().describe('How the deck editor lays out the cards.'),
});

export default DeckViewSettingsOptionsSchema;
