import { z } from 'zod';

import { testStrict } from '../../helpers';
import { DeckCommentSchema } from '../deck-comment';

const DeckCommentsSchema = z.object({
	data: z.array(DeckCommentSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default testStrict(DeckCommentsSchema);
