import { z } from 'zod';

import { ColorIdentityPercentagesSchema } from '../color-identity-percentages';
import { ColorPercentagesSchema } from '../color-percentages';
import { DeckListSchema } from '../deck-list';

/**
 * The deck behind the account's wish list. It is the deck list shape except
 * that Moxfield omits the two colour percentage maps and adds the deck's
 * `tags` map, which the library passes through untyped.
 */
const AccountWishListDeckSchema = z.strictObject({
	...DeckListSchema.shape,
	colorIdentityPercentages: ColorIdentityPercentagesSchema.nullish(),
	colorPercentages: ColorPercentagesSchema.nullish(),
	tags: z.record(z.string(), z.unknown()),
});

export default AccountWishListDeckSchema;
