import { z } from 'zod';

import { UserSummarySchema } from '../user-summary';

const UserSearchSchema = z.strictObject({
	data: z.array(UserSummarySchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default UserSearchSchema;
