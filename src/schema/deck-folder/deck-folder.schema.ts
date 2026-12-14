import { z } from 'zod';

/**
 * One folder of the signed-in user's deck library, as `decks.folders()` lists
 * it. `name` is the full path (`Commander/Precons`), the same value a deck
 * carries under `folder.name`.
 */
const DeckFolderSchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	id: z.string(),
	lastUpdatedAtUtc: z.coerce.date(),
	name: z.string(),
});

export default DeckFolderSchema;
