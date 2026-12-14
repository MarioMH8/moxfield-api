import { z } from 'zod';

import { AccountPreferencesSchema } from '../account-preferences';
import { AccountViewSettingsSchema } from '../account-view-settings';
import { VisibilitySchema } from '../visibility';

const AccountPermissionsSchema = z.array(z.string());

/**
 * Session credentials and account parameters inside a startup answer. The
 * tokens are placeholders in every fixture: a real one never reaches a test,
 * a log or a snapshot.
 *
 * `expiration` is a timestamp on the wire and is rebuilt into a `Date`, like
 * every other date the schemas declare.
 */
const AccountRefreshSchema = z.strictObject({
	/**
	 *Bearer token for the rest of the session.
	 */
	access_token: z.string(),
	check_promos: z.boolean(),
	collectionPublicId: z.string().nullish(),
	collectionVisibility: VisibilitySchema,
	date_of_birth: z.string().nullish(),
	email_address: z.string(),
	expiration: z.coerce.date(),
	expires_in_minutes: z.number(),
	is_email_confirmed: z.boolean(),
	mature_content_pref: z.string(),
	nolt_token: z.string().nullish(),
	permissions: AccountPermissionsSchema,
	preferences: AccountPreferencesSchema,
	profile_image_url: z.string().nullish(),
	/**
	 *Rotated refresh cookie, the same value the web client persists.
	 */
	refresh_token: z.string(),
	token_type: z.string(),
	user_id: z.string(),
	user_name: z.string(),
	view_settings: AccountViewSettingsSchema,
});

export default AccountRefreshSchema;
