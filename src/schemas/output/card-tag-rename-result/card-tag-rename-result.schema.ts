import { z } from 'zod';

/**
 * Answer of `PUT /card-tags/rename`: how many global and deck tags were
 * renamed or removed while collapsing the old name into the new one.
 */
const CardTagRenameResultSchema = z.strictObject({
	removedDeckTagCount: z.number(),
	removedGlobalTagCount: z.number(),
	renamedDeckTagCount: z.number(),
	renamedGlobalTagCount: z.number(),
});

export default CardTagRenameResultSchema;
