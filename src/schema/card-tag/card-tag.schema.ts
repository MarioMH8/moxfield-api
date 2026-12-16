import { z } from 'zod';

import { CardSchema } from '../card';
import { CardTagDeckSchema } from '../card-tag-deck';

/**
 * One card tag of the signed-in account, as `tags.list()` returns it: the tag
 * name, the card it is attached to and the deck that owns it. A global tag
 * carries `deck: null` (or omits the field).
 */
const CardTagSchema = z.strictObject({
	card: CardSchema,
	deck: CardTagDeckSchema.nullish(),
	/**
	 * Internal deck id of a deck tag; omitted for a global tag.
	 */
	deckId: z.string().optional(),
	id: z.string(),
	name: z.string(),
});

export default CardTagSchema;
