import { z } from 'zod';

import { DeckSearchItemSchema } from '../deck-search-item';

const DeckSearchSchema = z.strictObject({
	data: z.array(DeckSearchItemSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default DeckSearchSchema;
