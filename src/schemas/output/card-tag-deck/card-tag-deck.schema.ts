import { z } from 'zod';

import { ColorIdentitySchema } from '../color-identity';
import { ColorIdentityPercentagesSchema } from '../color-identity-percentages';
import { ColorPercentagesSchema } from '../color-percentages';

/**
 * The deck a card tag belongs to, as the settings page lists it: the ids and
 * the deck summary fields the row displays. A global tag has no deck.
 */
const CardTagDeckSchema = z.strictObject({
	colorIdentity: z.array(ColorIdentitySchema),
	colorIdentityPercentages: ColorIdentityPercentagesSchema,
	colorPercentages: ColorPercentagesSchema,
	colors: z.array(ColorIdentitySchema),
	format: z.string(),
	id: z.string(),
	isShared: z.boolean(),
	mainCardId: z.string().nullish(),
	mainCardIdIsBackFace: z.boolean(),
	mainCardIdIsCardFace: z.boolean(),
	name: z.string(),
	publicId: z.string(),
});

export default CardTagDeckSchema;
