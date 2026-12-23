import { z } from 'zod';

import { CardSchema } from '../card';
import { CollectionConditionSchema } from '../collection-condition';
import { CollectionGameSchema } from '../collection-game';
import { CollectionLanguageSchema } from '../collection-language';
import { FinishSchema } from '../finish';
import { RaritySchema } from '../rarity';

/**
 * One card of a collection or a trade binder: the card itself plus the copy
 * data the collection table shows. `id` is the collection card id the write
 * methods take, and `card.id` is the printing.
 *
 * `deck` and `tradeBinder` are passed through untyped, like the viewer maps of
 * a deck: Moxfield sends its own summary object there and the library only
 * promises that it is a map. The collection page reads `id` and `name` from
 * both.
 */
const CollectionItemSchema = z.strictObject({
	card: CardSchema,
	condition: CollectionConditionSchema,
	createdAtUtc: z.coerce.date().nullish(),
	deck: z.record(z.string(), z.unknown()).nullish(),
	finish: FinishSchema,
	game: CollectionGameSchema,
	id: z.string(),
	isAlter: z.boolean(),
	isFoil: z.boolean(),
	isPrefPrinting: z.boolean(),
	isProxy: z.boolean(),
	language: CollectionLanguageSchema.nullish(),
	lastUpdatedAtUtc: z.coerce.date().nullish(),
	notes: z.string().nullish(),
	purchasePrice: z.number().nullish(),
	quantity: z.number(),
	rarity: RaritySchema,
	tradeBinder: z.record(z.string(), z.unknown()).nullish(),
});

export default CollectionItemSchema;
