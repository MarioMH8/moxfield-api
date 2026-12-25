import { z } from 'zod';

import { CollectionItemSchema } from '../collection-item';
import { CollectionTotalsSchema } from '../collection-totals';

/**
 * One page of a public collection (`GET /v1/collections/search/{publicId}`).
 *
 * It carries the same totals as the private collection search plus the owner
 * the public collection page shows. Like the private search, `totals` is
 * optional because Moxfield omits it on some empty pages.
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
	totals: CollectionTotalsSchema.optional(),
	user: z.record(z.string(), z.unknown()),
});

export default PublicCollectionSearchSchema;
