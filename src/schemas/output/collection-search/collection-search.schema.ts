import { z } from 'zod';

import { CollectionItemSchema } from '../collection-item';

/**
 * One page of the signed-in account's collection (`GET /v1/collections/search`).
 *
 * The search pages with `pageNumber`/`pageSize` and also reports `hasMore`, so
 * a consumer can either follow the pagination metadata or keep asking with the
 * same `searchSessionId`. `totalPrices` is a map of provider-and-currency keys
 * to the summed value of the page, keyed by Moxfield; a provider with no value
 * is simply absent from the map, and the library passes the keys through
 * without interpreting them.
 *
 * The shape is inferred from the web client: the collection search cannot be
 * recorded without a live session, so the fixture is synthetic and `/strict`
 * reports a drift here as a change in Moxfield's payload.
 */
const CollectionSearchSchema = z.strictObject({
	data: z.array(CollectionItemSchema),
	hasMore: z.boolean(),
	pageNumber: z.number(),
	pageSize: z.number(),
	searchSessionId: z.string(),
	totalCommon: z.number(),
	totalMythic: z.number(),
	totalOverall: z.number(),
	totalPages: z.number(),
	totalPrices: z.record(z.string(), z.number()),
	totalRare: z.number(),
	totalResults: z.number(),
	totalUncommon: z.number(),
});

export default CollectionSearchSchema;
