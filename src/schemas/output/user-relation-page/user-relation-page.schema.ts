import { z } from 'zod';

import { UserSummarySchema } from '../user-summary';

/** Paginated followers or following list of one user. */
const UserRelationPageSchema = z.strictObject({
	data: z.array(UserSummarySchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default UserRelationPageSchema;
