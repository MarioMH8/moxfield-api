import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const HubListOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	filter: z.string().optional().describe('Case-insensitive substring match on the hub name.'),
});

export default HubListOptionsSchema;
