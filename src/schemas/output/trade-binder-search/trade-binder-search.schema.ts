import { z } from 'zod';

import { CollectionItemSchema } from '../collection-item';
import { TradeBinderSchema } from '../trade-binder';

/**
 * One page of a trade binder (`GET /v1/trade-binders/{publicId}/search`): the
 * binder itself plus its cards, with the same pagination and `searchSessionId`
 * as the collection search. The cards are collection items, so a binder entry
 * and a collection entry are the same shape.
 *
 * The shape is inferred from the web client, like the collection search: the
 * fixture is synthetic and `/strict` reports a drift here as a change in
 * Moxfield's payload.
 */
const TradeBinderSearchSchema = z.strictObject({
	data: z.array(CollectionItemSchema),
	hasMore: z.boolean(),
	pageNumber: z.number(),
	pageSize: z.number(),
	searchSessionId: z.string(),
	totalPages: z.number(),
	totalResults: z.number(),
	tradeBinder: TradeBinderSchema,
});

export default TradeBinderSearchSchema;
