import { z } from 'zod';

import { DeckListSchema } from '../deck-list';
import { VisibilitySchema } from '../visibility';

/**
 *Map from `uniqueCardId` to whether the card belongs to one Commander list.
 */
const AccountCardListSchema = z.record(z.string(), z.boolean());

/**
 *One user name to whether the account follows it.
 */
const AccountFollowMapSchema = z.record(z.string(), z.boolean()).optional();

const AccountPermissionsSchema = z.array(z.string());

/**
 *Per-user flag bag; Moxfield owns its keys.
 */
const AccountSettingsSchema = z.record(z.string(), z.unknown());

/**
 * Answer of `POST /v1/startup/authenticated`: the whole context of the
 * signed-in account in one payload.
 *
 * Only the sections the library promises are modelled; a section that Moxfield
 * owns entirely (the per-user `preferences` and `view_settings` bags) is typed
 * as a record of unknown values instead of pretending to know each key.
 */
const AccountContextSchema = z.strictObject({
	/**
	 * Card lists the deck builder marks: `gameChangers`, `extraTurns`,
	 * `massLandDenial` and `tutors`, each a map from `uniqueCardId` to whether
	 * the card belongs to that list.
	 */
	allLists: z.strictObject({
		extraTurns: AccountCardListSchema,
		gameChangers: AccountCardListSchema,
		massLandDenial: AccountCardListSchema,
		tutors: AccountCardListSchema,
	}),
	/**
	 * User names the account already follows, as the map the web client keeps
	 * in memory, so a new session knows which profiles show as followed.
	 */
	follows: z.strictObject({
		followers: AccountFollowMapSchema,
		following: AccountFollowMapSchema,
	}),
	/**
	 * Session credentials and account settings. `expiration` is a timestamp on
	 * the wire and is rebuilt into a `Date`, like every other date the schemas
	 * declare.
	 */
	refresh: z.strictObject({
		/**
		 * Bearer token for the rest of the session. The fixture stores a
		 * placeholder: a real token never reaches a test, a log or a snapshot.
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
		/**
		 * Per-user flags the deck builder stores (`collectionStyle`,
		 * `hasConfirmedCardTraderModal`, …). Moxfield adds and removes keys
		 * here, so the library hands the bag over without promising its shape.
		 */
		preferences: AccountSettingsSchema,
		profile_image_url: z.string().nullish(),
		/**
		 * Rotated refresh cookie, the same value the web client persists when
		 * a startup rotates it. Placeholder in the fixture.
		 */
		refresh_token: z.string(),
		token_type: z.string(),
		user_id: z.string(),
		user_name: z.string(),
		view_settings: AccountSettingsSchema,
	}),
	/**
	 * The account's wish list, which is a deck Moxfield keeps for every user.
	 * Same shape as `GET /v3/decks/all/{publicId}`.
	 */
	wishList: z.strictObject({
		deck: DeckListSchema,
	}),
});

export default AccountContextSchema;
