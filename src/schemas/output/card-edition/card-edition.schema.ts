import { z } from 'zod';

import { PricesSchema } from '../prices';
import { RaritySchema } from '../rarity';

/**
 * One printing of a card as the card page lists it. `name` is the name of the
 * **set** and `abbreviation` is its code, which is the opposite of what the
 * names suggest, so `CardSchema.name` and `CardSchema.set` are the fields to read
 * for the card itself.
 */
const CardEditionSchema = z.strictObject({
	abbreviation: z.string(),
	border_color: z.string(),
	cardId: z.string(),
	cn: z.string(),
	frame: z.string().nullish(),
	frame_effects: z.array(z.string()).nullish(),
	hasEtched: z.boolean(),
	hasFoil: z.boolean(),
	hasGlossy: z.boolean(),
	hasNonFoil: z.boolean(),
	imageCardId: z.string(),
	imageCardIdIsCardFace: z.boolean(),
	name: z.string(),
	prices: PricesSchema,
	promo_types: z.array(z.string()),
	rarity: RaritySchema,
	releasedAt: z.coerce.date().nullish(),
	uniqueCardId: z.string(),
});

export default CardEditionSchema;
