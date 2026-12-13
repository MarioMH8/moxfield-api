import { z } from 'zod';

import { HubItemSchema } from '../hub';

const HubSearchSchema = z.strictObject({
	data: z.array(HubItemSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default HubSearchSchema;
