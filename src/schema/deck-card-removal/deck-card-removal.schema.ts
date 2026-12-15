import { z } from 'zod';

/**
 * Answer of `DELETE /v2/decks/{id}/cards/{board}/{cardId}`. Moxfield answers
 * the bracket it recalculated after removing the card and nothing else, so the
 * caller reads the board again when it needs the decklist.
 */
const DeckCardRemovalSchema = z.strictObject({
	autoBracket: z.number().nullish(),
});

export default DeckCardRemovalSchema;
