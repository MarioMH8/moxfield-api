import { z } from 'zod';

/**
 *Map from `uniqueCardId` to whether the card belongs to one Commander list.
 */
const AccountCardListSchema = z.record(z.string(), z.boolean());

/**
 * Card lists the deck builder marks: `gameChangers`, `extraTurns`,
 * `massLandDenial` and `tutors`, each a map from `uniqueCardId` to whether the
 * card belongs to that list.
 */
const AccountListsSchema = z.strictObject({
	extraTurns: AccountCardListSchema,
	gameChangers: AccountCardListSchema,
	massLandDenial: AccountCardListSchema,
	tutors: AccountCardListSchema,
});

export default AccountListsSchema;
