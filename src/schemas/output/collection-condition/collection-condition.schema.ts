import { z } from 'zod';

/**
 * Condition of one collection item, as the collection page writes it. The web
 * client sends and shows the same six values for paper cards.
 */
const CollectionConditionSchema = z.union([
	z.literal('mint'),
	z.literal('nearMint'),
	z.literal('slightlyPlayed'),
	z.literal('moderatelyPlayed'),
	z.literal('heavilyPlayed'),
	z.literal('damaged'),
]);

export default CollectionConditionSchema;
