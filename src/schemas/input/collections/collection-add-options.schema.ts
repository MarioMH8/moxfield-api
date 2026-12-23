import { z } from 'zod';

import CollectionConditionSchema from '../../output/collection-condition/collection-condition.schema';
import CollectionGameSchema from '../../output/collection-game/collection-game.schema';
import FinishSchema from '../../output/finish/finish.schema';
import { nonEmptyString, quantity } from '../internal';

/**
 * Fields of one collection card. `cardId` is the printing id; the rest match
 * the columns of the collection page. `setPrefPrinting` travels in the query
 * of `add()` only, so it is not part of the body.
 */
const CollectionAddOptionsSchema = z.strictObject({
	cardId: nonEmptyString.describe('Printing id of the card, not its uniqueCardId.'),
	cardLanguageId: nonEmptyString.optional().describe('Card language id, for example `LD58x` for English.'),
	condition: CollectionConditionSchema.optional().describe(
		'Condition of the copies; Moxfield defaults to near mint.'
	),
	deckId: nonEmptyString.optional().describe('Internal id of the deck the copies belong to.'),
	finish: FinishSchema.optional().describe('Finish of the copies.'),
	game: CollectionGameSchema.optional().describe('Collection the copies live in.'),
	isAlter: z.boolean().optional().describe('Whether the copies are alters.'),
	isProxy: z.boolean().optional().describe('Whether the copies are playtest proxies.'),
	notes: z.string().optional().describe('Free-text notes on the copies.'),
	purchasePrice: z.number().min(0).optional().describe('Purchase price per copy.'),
	quantity: quantity.describe('Copies to add, 1-99.'),
	setPrefPrinting: z
		.boolean()
		.optional()
		.describe('Query flag that also stores the card as preferred printing when true.'),
	tradeBinderId: nonEmptyString.optional().describe('Internal id of the trade binder the copies belong to.'),
});

export default CollectionAddOptionsSchema;
