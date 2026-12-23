import { z } from 'zod';

/**
 * Per-rarity totals the collection and trade binder pages report both at the
 * top level and grouped under `totals`.
 */
const CollectionTotalsSchema = z.strictObject({
	totalCommon: z.number(),
	totalMythic: z.number(),
	totalOverall: z.number(),
	totalRare: z.number(),
	totalUncommon: z.number(),
});

export default CollectionTotalsSchema;
