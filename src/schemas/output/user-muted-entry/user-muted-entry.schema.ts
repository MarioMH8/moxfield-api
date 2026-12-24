import { z } from 'zod';

import { UserSummarySchema } from '../user-summary';

/** One muted user entry returned by `GET /v1/users/muted`. */
const UserMutedEntrySchema = z.strictObject({
	id: z.string(),
	mutedAtUtc: z.coerce.date(),
	user: UserSummarySchema,
});

export default UserMutedEntrySchema;
