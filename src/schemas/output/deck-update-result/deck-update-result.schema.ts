import { z } from 'zod';

/**
 * Answer of `PUT /v2/decks/{id}`: the fields Moxfield recalculated after
 * saving the deck settings, not the whole deck. `autoBracket` and `bracket`
 * are absent when brackets are ignored, and `mediaLinks` lists the custom
 * media links stored on the deck.
 */
const DeckUpdateResultSchema = z.strictObject({
	autoBracket: z.number().nullish(),
	bracket: z.number().nullish(),
	exportId: z.uuid(),
	ignoreBrackets: z.boolean(),
	mediaLinks: z.array(z.unknown()),
});

export default DeckUpdateResultSchema;
