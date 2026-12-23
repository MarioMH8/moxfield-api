import { z } from 'zod';

import { CollectionItemSchema } from '../collection-item';

/**
 * One page of a public collection (`GET /v1/collections/search/{publicId}`).
 *
 * It carries the collection items and the owner the public collection page
 * shows, but not the private account's totals: those are only in
 * `CollectionSearchSchema`.
 *
 * The shape is inferred from the web client; see `CollectionSearchSchema`.
 */
const PublicCollectionSearchSchema = z.strictObject({
	data: z.array(CollectionItemSchema),
	hasMore: z.boolean(),
	pageNumber: z.number(),
	pageSize: z.number(),
	searchSessionId: z.string(),
	totalPages: z.number(),
	totalResults: z.number(),
	user: z.record(z.string(), z.unknown()),
});

export default PublicCollectionSearchSchema;
