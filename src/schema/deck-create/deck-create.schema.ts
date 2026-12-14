import { z } from 'zod';

/**
 * Cards per board that Moxfield imported while creating the deck.
 */
const BoardCountsSchema = z.strictObject({
	attractions: z.number(),
	companions: z.number(),
	contraptions: z.number(),
	mainboard: z.number(),
	maybeboard: z.number(),
	planes: z.number(),
	schemes: z.number(),
	sideboard: z.number(),
	stickers: z.number(),
	tokens: z.number(),
});

const BoardSummarySchema = z.strictObject({
	boardCounts: BoardCountsSchema,
});

/**
 * Answer of `POST /v3/decks`. Moxfield creates the deck and reports how many
 * cards the initial `importText` and the board texts contributed; `errors`
 * lists the lines it could not resolve, so a deck can exist with errors.
 */
const DeckCreateSchema = z.strictObject({
	boardSummary: BoardSummarySchema,
	errors: z.array(z.string()),
	isSuccessful: z.boolean(),
	publicId: z.string(),
	totalImportedCount: z.number(),
});

export default DeckCreateSchema;
