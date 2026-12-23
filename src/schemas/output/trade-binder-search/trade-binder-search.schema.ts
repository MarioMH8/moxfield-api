import { z } from 'zod';

import { CollectionItemSchema } from '../collection-item';
import { TradeBinderSchema } from '../trade-binder';

/**
 * One page of a trade binder (`GET /v1/trade-binders/{publicId}/search`):
 * the binder itself plus its cards, with the same totals as the collection
 * search but without `areTotalsPartial`.
 */
const TradeBinderSearchSchema = z.strictObject({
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
	totalPrices: z.record(z.string(), z.number()).optional(),
	totalRare: z.number(),
	totalResults: z.number(),
	totalUncommon: z.number(),
	totals: z
		.strictObject({
			totalCommon: z.number(),
			totalMythic: z.number(),
			totalOverall: z.number(),
			totalRare: z.number(),
			totalUncommon: z.number(),
		})
		.optional(),
	tradeBinder: TradeBinderSchema,
});

export default TradeBinderSearchSchema;
