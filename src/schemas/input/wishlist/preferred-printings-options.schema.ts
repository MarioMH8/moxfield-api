import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const PreferredPrintingsOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	filter: z.string().optional().describe('Case-insensitive substring match on the card name.'),
});

export default PreferredPrintingsOptionsSchema;
