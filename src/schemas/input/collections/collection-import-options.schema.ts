import { z } from 'zod';

import CollectionConditionSchema from '../../output/collection-condition/collection-condition.schema';
import { nonEmptyString } from '../internal';

/**
 * Query options shared by the collection imports: condition, language, target
 * trade binder and pricing provider. Every value is optional and omitted from
 * the query when not set.
 */
const CollectionImportOptionsSchema = z.strictObject({
	cardLanguageId: nonEmptyString.optional().describe('Card language id, for example `LD58x` for English.'),
	condition: CollectionConditionSchema.optional().describe('Condition assigned to the imported copies.'),
	pricingProvider: z.string().optional().describe('Provider code used to price the imported cards.'),
	tradeBinderId: nonEmptyString.optional().describe('Internal trade binder id the imported copies go into.'),
});

export default CollectionImportOptionsSchema;
