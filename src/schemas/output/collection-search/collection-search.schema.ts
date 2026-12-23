import { z } from 'zod';

import { CollectionItemSchema } from '../collection-item';

/**
 * One page of the signed-in account's collection (`GET /v1/collections/search`).
 *
 * The page carries the per-rarity totals at the top level and again under
 * `totals`; `totalPrices` maps provider-and-currency keys to summed values,
 * and the library passes those keys through without interpreting them.
 */
const CollectionSearchSchema = z.strictObject({
	areTotalsPartial: z.boolean(),
	data: z.array(CollectionItemSchema),
	hasMore: z.boolean().optional(),
	isEmpty: z.boolean(),
	pageNumber: z.number(),
	pageSize: z.number(),
	searchSessionId: z.string().optional(),
	totalCommon: z.number(),
	totalMythic: z.number(),
	totalOverall: z.number(),
	totalPages: z.number(),
	totalPrices: z.record(z.string(), z.number()),
	totalRare: z.number(),
	totalResults: z.number(),
	totalUncommon: z.number(),
	totals: z.strictObject({
		totalCommon: z.number(),
		totalMythic: z.number(),
		totalOverall: z.number(),
		totalRare: z.number(),
		totalUncommon: z.number(),
	}),
});

export default CollectionSearchSchema;
