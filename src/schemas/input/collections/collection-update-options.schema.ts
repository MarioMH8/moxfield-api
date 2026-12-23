import { z } from 'zod';

import CollectionConditionSchema from '../../output/collection-condition/collection-condition.schema';
import CollectionGameSchema from '../../output/collection-game/collection-game.schema';
import FinishSchema from '../../output/finish/finish.schema';
import { nonEmptyString, quantity } from '../internal';

/**
 * Fields that can change on one collection item (`PUT /v1/collections/{id}`).
 * A `null` clears the optional references and values; omitting a field keeps
 * the current value.
 */
const CollectionUpdateOptionsSchema = z.strictObject({
	cardLanguageId: nonEmptyString.nullable().optional().describe('Card language id; null clears it.'),
	condition: CollectionConditionSchema.optional().describe('New condition of the copies.'),
	deckId: nonEmptyString.nullable().optional().describe('Internal deck id; null removes the deck link.'),
	finish: FinishSchema.optional().describe('New finish of the copies.'),
	game: CollectionGameSchema.optional().describe('Collection the copies live in.'),
	isAlter: z.boolean().optional().describe('Whether the copies are alters.'),
	isProxy: z.boolean().optional().describe('Whether the copies are playtest proxies.'),
	notes: z.string().nullable().optional().describe('Free-text notes; null clears them.'),
	purchasePrice: z.number().min(0).nullable().optional().describe('Purchase price per copy; null clears it.'),
	quantity: quantity.optional().describe('Copies left, 1-99.'),
	tradeBinderId: nonEmptyString
		.nullable()
		.optional()
		.describe('Internal trade binder id; null removes the binder link.'),
});

export default CollectionUpdateOptionsSchema;
