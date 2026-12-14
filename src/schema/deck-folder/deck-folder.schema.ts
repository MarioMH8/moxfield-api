import { z } from 'zod';

/**
 * One folder of the signed-in user's deck library, as `decks.folders()` lists
 * it. `name` is the full path (`Commander/Precons`), the same value a deck
 * carries under `folder.name`; `deckCount` is how many decks live in it.
 */
const DeckFolderSchema = z.strictObject({
	deckCount: z.number(),
	id: z.string(),
	name: z.string(),
});

export default DeckFolderSchema;
