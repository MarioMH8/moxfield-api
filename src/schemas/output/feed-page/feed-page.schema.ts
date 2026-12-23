import { z } from 'zod';

import { SocialPostSchema } from '../social-post';

/** A page of posts returned by the timeline or deck feed. */
const FeedPageSchema = z.strictObject({
	data: z.array(SocialPostSchema),
	hasMore: z.boolean().optional(),
});

export default FeedPageSchema;
