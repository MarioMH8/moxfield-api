import { z } from 'zod';

import { UserSummarySchema } from '../user-summary';

/** One blocked user entry returned by `GET /v1/users/blocked`. */
const UserBlockedEntrySchema = z.strictObject({
	blockedAtUtc: z.coerce.date(),
	id: z.string(),
	user: UserSummarySchema,
});

export default UserBlockedEntrySchema;
