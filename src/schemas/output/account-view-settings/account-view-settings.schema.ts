import { z } from 'zod';

/**
 * Default view of the deck builder for the signed-in user. Moxfield's client
 * reads these keys when it renders a deck; every one of them is optional
 * because a fresh account only carries the ones it changed, and the schema
 * names the set the library documents.
 */
const AccountViewSettingsSchema = z.strictObject({
	allowMultiplePrintings: z.boolean().optional(),
	collectionStyle: z.string().optional(),
	columns: z.string().optional(),
	foilMode: z.string().optional(),
	groupBy: z.string().optional(),
	ignoreAuthorOverrides: z.boolean().optional(),
	isDarkModeEnabled: z.boolean().optional(),
	isHighlightBarEnabled: z.boolean().optional(),
	personalDeckListMode: z.string().optional(),
	playStyle: z.string().optional(),
	primerTheme: z.string().optional(),
	showLegalOnly: z.boolean().optional(),
	sortBy: z.string().optional(),
	splitPrimerWidth: z.number().optional(),
	useMana: z.boolean().optional(),
	usePrice: z.boolean().optional(),
	useSet: z.boolean().optional(),
	useTiers: z.boolean().optional(),
	viewAsAuthorIntends: z.boolean().optional(),
	viewMode: z.string().optional(),
});

export default AccountViewSettingsSchema;
