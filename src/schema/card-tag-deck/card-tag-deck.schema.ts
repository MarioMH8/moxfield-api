import { z } from 'zod';

/**
 * The deck a card tag belongs to. `null` (or an absent field) marks a global
 * tag, which applies to every deck; a deck tag carries the deck ids and name
 * the settings page links to.
 */
const CardTagDeckSchema = z.strictObject({
	id: z.string(),
	name: z.string(),
	publicId: z.string(),
});

export default CardTagDeckSchema;
