import { z } from 'zod';

/**
 * Answer of `POST /v2/decks/{publicId}/clone`: the internal id and the public
 * id of the new deck. The full deck is read with `deckList.findById(publicId)`.
 */
const DeckCloneResultSchema = z.strictObject({
	id: z.string(),
	publicId: z.string(),
});

export default DeckCloneResultSchema;
