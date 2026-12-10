import { z } from 'zod';

import { testStrict } from '../../helpers';
import { UserProfileSchema } from '../user-profile';
import { UserSummarySchema } from '../user-summary';

const UserTopSchema = z.object({
	spotlightUser: UserProfileSchema,
	topFollowedUsers: z.array(UserSummarySchema),
	topNewestUsers: z.array(UserSummarySchema),
	topViewedUsers: z.array(UserSummarySchema),
});

export default testStrict(UserTopSchema);
