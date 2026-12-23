import { z } from 'zod';

/**
 * Short-lived token Moxfield issues to authorize the collection download
 * (`POST /v1/account/token/download`). The download endpoint takes this token
 * in the query string instead of accepting the session bearer directly.
 */
const CollectionDownloadTokenTypeSchema = z.strictObject({
	access_token: z.string(),
	expires_in_minutes: z.number(),
	token_type: z.string(),
});

export default CollectionDownloadTokenTypeSchema;
