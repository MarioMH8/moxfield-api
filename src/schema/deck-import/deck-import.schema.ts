import { z } from 'zod';

import { BoardTypeSchema } from '../board-type';
import { DeckListSchema } from '../deck-list';

/**
 * Cards per board that Moxfield imported. Moxfield omits the boards a partial
 * import does not touch, so every board is optional.
 */
const BoardCountsSchema = z.partialRecord(BoardTypeSchema, z.number());

const BoardSummarySchema = z.strictObject({
	boardCounts: BoardCountsSchema,
});

/**
 * Answer of `POST /v3/decks/{id}/import` and `/import-file`: the deck as it is
 * after the import, whether every line was resolved, the cards per board and
 * the lines Moxfield could not resolve. A partial import still answers
 * `isSuccessful: true` and leaves the unresolved lines in the deck editor.
 */
const DeckImportSchema = z.strictObject({
	boardSummary: BoardSummarySchema,
	deck: DeckListSchema,
	errors: z.array(z.string()),
	isSuccessful: z.boolean(),
	publicId: z.string(),
	totalImportedCount: z.number(),
});

export default DeckImportSchema;
