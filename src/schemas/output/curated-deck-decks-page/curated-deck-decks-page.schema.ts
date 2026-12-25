import { z } from 'zod';

import { CuratedDeckEntrySchema } from '../curated-deck-entry';

const CuratedDeckDecksPageSchema = z.strictObject({
	data: z.array(CuratedDeckEntrySchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default CuratedDeckDecksPageSchema;
