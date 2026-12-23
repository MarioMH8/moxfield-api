import { z } from 'zod';

import { VisibilitySchema } from '../visibility';

/**
 * One trade binder of the signed-in account. `publicId` is the id the binder
 * page and the search take; `id` is the one the write methods take.
 *
 * `createdBy` is passed through untyped: the binder page reads `userName` from
 * it and Moxfield sends its own user summary there.
 */
const TradeBinderSchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	createdBy: z.record(z.string(), z.unknown()).nullish(),
	description: z.string().nullish(),
	id: z.string(),
	isPinned: z.boolean(),
	lastUpdatedAtUtc: z.coerce.date(),
	name: z.string(),
	publicId: z.string(),
	visibility: VisibilitySchema,
});

export default TradeBinderSchema;
