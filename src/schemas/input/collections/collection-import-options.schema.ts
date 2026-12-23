import { z } from 'zod';

import CollectionConditionSchema from '../../output/collection-condition/collection-condition.schema';
import CollectionGameSchema from '../../output/collection-game/collection-game.schema';
import { nonEmptyString, quantity } from '../internal';
import CollectionImportFormatSchema from './collection-import-format.schema';

/**
 * Options shared by the collection imports: condition, language, target trade
 * binder, pricing provider, game, notes, default quantity and import format.
 * The library maps these option names to Moxfield's `default*` query or body
 * names for each endpoint.
 */
const CollectionImportOptionsSchema = z.strictObject({
	cardLanguageId: nonEmptyString.optional().describe('Card language id, for example `LD58x` for English.'),
	condition: CollectionConditionSchema.optional().describe('Condition assigned to the imported copies.'),
	format: CollectionImportFormatSchema.optional().describe(
		'Import source or file format; Moxfield defaults files to moxfield and supports TappedOut profiles.'
	),
	game: CollectionGameSchema.optional().describe('Collection the imported copies live in.'),
	notes: z.string().optional().describe('Free-text notes attached to the imported copies.'),
	pricingProvider: z.string().optional().describe('Provider code used to price the imported cards.'),
	quantity: quantity.optional().describe('Default copies per imported line, 1-99.'),
	tradeBinderId: nonEmptyString.optional().describe('Internal trade binder id the imported copies go into.'),
});

export default CollectionImportOptionsSchema;
