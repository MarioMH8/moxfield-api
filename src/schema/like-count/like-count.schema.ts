import { z } from 'zod';

/**
 * Answer of the like and unlike endpoints: the new total of likes.
 */
const LikeCountSchema = z.strictObject({
	likeCount: z.number(),
});

export default LikeCountSchema;
