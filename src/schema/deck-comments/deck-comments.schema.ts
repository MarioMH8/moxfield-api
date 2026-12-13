import { z } from 'zod';

import { DeckCommentSchema } from '../deck-comment';

const DeckCommentsSchema = z.strictObject({
	data: z.array(DeckCommentSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default DeckCommentsSchema;
