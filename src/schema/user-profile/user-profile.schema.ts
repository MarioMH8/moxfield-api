import { z } from 'zod';

import { testStrict } from '../../helpers';
import { BadgeSchema } from '../badge';
import { VisibilitySchema } from '../visibility';

const UserProfileSchema = z.object({
	backgroundImageType: z.string(),
	/**
	 * Only present on profiles that have uploaded a background image.
	 */
	backgroundImageUrl: z.string().nullish(),
	badges: z.array(BadgeSchema),
	collectionVisibility: VisibilitySchema,
	deckCount: z.number(),
	/**
	 * Only present on profiles that have set a display name.
	 */
	displayName: z.string().nullish(),
	externalSites: z.record(z.string(), z.string()),
	followerCount: z.number(),
	followingCount: z.number(),
	/**
	 * Only present on profiles that have set preferred pronouns.
	 */
	preferredPronouns: z.string().nullish(),
	profile: z.string().nullish(),
	profileImageType: z.string(),
	profileImageUrl: z.string().nullish(),
	userName: z.string(),
	userSinceUtc: z.coerce.date(),
	wishListVisibility: VisibilitySchema,
});

export default testStrict(UserProfileSchema);
