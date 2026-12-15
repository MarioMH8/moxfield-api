import { z } from 'zod';

import { BoardTypeSchema } from '../board-type';
import { DeckListSchema } from '../deck-list';

/**
 * Cards per board that Moxfield imported while creating the deck. Moxfield
 * omits the boards a creation answer does not include, so every board is
 * optional.
 */
const BoardCountsSchema = z.partialRecord(BoardTypeSchema, z.number());

const BoardSummarySchema = z.strictObject({
	boardCounts: BoardCountsSchema,
});

/**
 * Answer of `POST /v3/decks`. Moxfield creates the deck, returns it in full
 * under `deck` (with its `tags` map) and reports how many cards the initial
 * `importText` and the board texts contributed; `errors` lists the lines it
 * could not resolve, so a deck can exist with errors.
 */
const DeckCreateSchema = z.strictObject({
	boardSummary: BoardSummarySchema,
	deck: DeckListSchema,
	errors: z.array(z.string()),
	isSuccessful: z.boolean(),
	publicId: z.string(),
	totalImportedCount: z.number(),
});

export default DeckCreateSchema;
