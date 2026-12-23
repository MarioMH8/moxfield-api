import { z } from 'zod';

import { CollectionItemSchema } from '../collection-item';

/**
 * One page of a public collection (`GET /v1/collections/search/{publicId}`).
 *
 * It carries the same totals as the private collection search plus the owner
 * the public collection page shows.
 */
const PublicCollectionSearchSchema = z.strictObject({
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
	user: z.record(z.string(), z.unknown()),
});

export default PublicCollectionSearchSchema;
