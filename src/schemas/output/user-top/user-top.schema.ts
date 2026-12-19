import { z } from 'zod';

import { UserProfileSchema } from '../user-profile';
import { UserSummarySchema } from '../user-summary';

const UserTopSchema = z.strictObject({
	spotlightUser: UserProfileSchema,
	topFollowedUsers: z.array(UserSummarySchema),
	topNewestUsers: z.array(UserSummarySchema),
	topViewedUsers: z.array(UserSummarySchema),
});

export default UserTopSchema;
