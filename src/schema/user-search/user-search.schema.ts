import { z } from 'zod';

import { testStrict } from '../../helpers';
import { UserSummarySchema } from '../user-summary';

const UserSearchSchema = z.object({
	data: z.array(UserSummarySchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default testStrict(UserSearchSchema);
