import { z } from 'zod';

/**
 * Answer of `PUT /v1/decks/{id}/bracket`: the bracket Moxfield recalculated
 * (`autoBracket`), the bracket the deck now carries (`bracket`), the owner
 * bracket (`userBracket`) and whether brackets are ignored. `bracket` is absent when `ignoreBrackets` is true.
 */
const DeckBracketSchema = z.strictObject({
	autoBracket: z.number().nullish(),
	bracket: z.number().nullish(),
	ignoreBrackets: z.boolean(),
	userBracket: z.number().nullish(),
});

export default DeckBracketSchema;
