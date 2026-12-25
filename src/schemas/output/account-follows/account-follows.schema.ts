import { z } from 'zod';

/**
 * One user name to whether the account follows it, as the map the web client
 * keeps in memory after it loads the follows.
 */
const AccountFollowMapSchema = z.record(z.string(), z.boolean()).optional();

/**
 * User names the account already follows, so a new session knows which
 * profiles show as followed without a second request.
 */
const AccountFollowsSchema = z.strictObject({
	followers: AccountFollowMapSchema,
	following: AccountFollowMapSchema,
});

export default AccountFollowsSchema;
