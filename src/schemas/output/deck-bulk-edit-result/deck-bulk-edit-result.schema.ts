import { z } from 'zod';

import { BoardTypeSchema } from '../board-type';
import { DeckBulkEditSchema } from '../deck-bulk-edit';
import { DeckListSchema } from '../deck-list';

const BoardCountsSchema = z.partialRecord(BoardTypeSchema, z.number());

const BoardSummarySchema = z.strictObject({
	boardCounts: BoardCountsSchema,
});

const BoardErrorLinesSchema = z.array(z.string());

const BoardErrorsSchema = z.strictObject({
	boards: z.partialRecord(BoardTypeSchema, BoardErrorLinesSchema),
});

/**
 * Answer of `decks.saveBoards()` (`PUT /v3/decks/{publicId}/bulk-edit`).
 * `isSuccessful` says whether Moxfield applied the decklist text; the answer
 * also carries the updated deck, the cards per board, the unresolved lines per
 * board and the bulk edit view Moxfield now stores.
 */
const DeckBulkEditResultSchema = z.strictObject({
	boardSummary: BoardSummarySchema,
	bulkEdit: DeckBulkEditSchema,
	deck: DeckListSchema.nullish(),
	errors: BoardErrorsSchema,
	isSuccessful: z.boolean(),
});

export default DeckBulkEditResultSchema;
