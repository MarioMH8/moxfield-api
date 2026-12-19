import { z } from 'zod';

/**
 * One user the account has muted, as the startup answer carries it. The user
 * summary keeps `displayName` optional because Moxfield omits it in some mute
 * paths.
 */
const AccountMutedUserSummarySchema = z.strictObject({
	badges: z.array(z.string()),
	displayName: z.string().nullish(),
	profileImageUrl: z.url().nullish(),
	userName: z.string(),
});

const AccountMutedUserSchema = z.strictObject({
	id: z.string(),
	mutedAtUtc: z.coerce.date(),
	user: AccountMutedUserSummarySchema,
});

export default AccountMutedUserSchema;
