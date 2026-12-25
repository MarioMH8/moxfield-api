import { z } from 'zod';

import { DeckHistoryItemSchema } from '../deck-history-item';

const DeckHistorySchema = z.strictObject({
	data: z.array(DeckHistoryItemSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default DeckHistorySchema;
