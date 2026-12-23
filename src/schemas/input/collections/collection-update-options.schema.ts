import { z } from 'zod';

import CollectionConditionSchema from '../../output/collection-condition/collection-condition.schema';
import CollectionGameSchema from '../../output/collection-game/collection-game.schema';
import FinishSchema from '../../output/finish/finish.schema';
import { nonEmptyString, quantity } from '../internal';

/**
 * Fields of one collection item edit (`PUT /v1/collections/{id}`). `cardId`,
 * `cardLanguageId` and `quantity` are required by Moxfield; the rest keep
 * their value when omitted, and a `null` clears the optional references and
 * values.
 */
const CollectionUpdateOptionsSchema = z.strictObject({
	cardId: nonEmptyString.describe('Printing id of the card, not its uniqueCardId.'),
	cardLanguageId: nonEmptyString.describe('Card language id, for example `LD58x` for English.'),
	condition: CollectionConditionSchema.optional().describe('New condition of the copies.'),
	deckId: nonEmptyString.nullable().optional().describe('Internal deck id; null removes the deck link.'),
	finish: FinishSchema.optional().describe('New finish of the copies.'),
	game: CollectionGameSchema.optional().describe('Collection the copies live in.'),
	isAlter: z.boolean().optional().describe('Whether the copies are alters.'),
	isProxy: z.boolean().optional().describe('Whether the copies are playtest proxies.'),
	notes: z.string().nullable().optional().describe('Free-text notes; null clears them.'),
	purchasePrice: z.number().min(0).nullable().optional().describe('Purchase price per copy; null clears it.'),
	quantity: quantity.describe('Copies left, 1-99.'),
	tradeBinderId: nonEmptyString
		.nullable()
		.optional()
		.describe('Internal trade binder id; null removes the binder link.'),
});

export default CollectionUpdateOptionsSchema;
