import { z } from 'zod';

import { DeckListSchema } from '../deck-list';

/**
 * Answer of `POST /v3/decks/{id}/import` and `/import-file`: the deck as it is
 * after the import, plus whether every line was resolved. A partial import
 * still answers `isSuccessful: true` and leaves the unresolved lines in the
 * deck editor.
 */
const DeckImportSchema = z.strictObject({
	deck: DeckListSchema,
	isSuccessful: z.boolean(),
});

export default DeckImportSchema;
