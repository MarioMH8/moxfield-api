import { z } from 'zod';

/**
 * Lightweight user shape returned by the user search and top-users endpoints.
 * `badges` contains badge keys (for example `creator` or `level-1`), not the
 * full badge objects returned by `GET /v1/users/{userName}`.
 */
const UserSummarySchema = z.strictObject({
	badges: z.array(z.string()),
	/**
	 * Omitted by some lists and by comments authored through the API.
	 */
	displayName: z.string().optional(),
	/**
	 * Omitted by some lists, for example `topNewestUsers` and user search.
	 */
	profileImageUrl: z.string().nullish(),
	userName: z.string(),
});

export default UserSummarySchema;
