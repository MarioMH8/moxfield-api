import { z } from 'zod';

import { testStrict } from '../../helpers';
import { HubItemSchema } from '../hub';

const HubSearchSchema = z.object({
	data: z.array(HubItemSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default testStrict(HubSearchSchema);
