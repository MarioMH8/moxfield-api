import { z } from 'zod';

import { SocialPostSchema } from '../social-post';

/** A page of posts returned by the timeline, a deck feed or post replies. */
const FeedPageSchema = z.strictObject({
	feed: z.array(SocialPostSchema),
});

export default FeedPageSchema;
