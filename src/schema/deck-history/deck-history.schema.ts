import { z } from 'zod';

import { testStrict } from '../../helpers';
import { DeckHistoryItemSchema } from '../deck-history-item';

const DeckHistorySchema = z.object({
	data: z.array(DeckHistoryItemSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default testStrict(DeckHistorySchema);
