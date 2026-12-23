import { z } from 'zod';

import { PreferredPrintingSchema } from '../preferred-printing';

/**
 * One page of the account's preferred printings, with the same pagination
 * metadata as the other paginated helpers.
 */
const PreferredPrintingPageSchema = z.strictObject({
	data: z.array(PreferredPrintingSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default PreferredPrintingPageSchema;
