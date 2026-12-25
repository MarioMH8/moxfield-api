import { z } from 'zod';

import { CuratedDeckSummarySchema } from '../curated-deck-summary';

const CuratedDeckListPageSchema = z.strictObject({
	data: z.array(CuratedDeckSummarySchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default CuratedDeckListPageSchema;
