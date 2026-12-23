import { z } from 'zod';

/** Maps of user names the account follows and its followers, as `GET /v1/users/follows` returns them. */
const UserFollowsMapSchema = z.strictObject({
	followers: z.record(z.string(), z.boolean()),
	following: z.record(z.string(), z.boolean()),
});

export default UserFollowsMapSchema;
