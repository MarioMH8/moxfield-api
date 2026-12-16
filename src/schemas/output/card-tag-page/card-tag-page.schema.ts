import { z } from 'zod';

import { CardTagSchema } from '../card-tag';

/**
 * One page of the signed-in account's card tags (`GET /card-tags`), with the
 * pagination metadata the settings page paginates with. `isEmpty` is the flag
 * the page reads to show its empty state.
 */
const CardTagPageSchema = z.strictObject({
	data: z.array(CardTagSchema),
	isEmpty: z.boolean().optional(),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default CardTagPageSchema;
