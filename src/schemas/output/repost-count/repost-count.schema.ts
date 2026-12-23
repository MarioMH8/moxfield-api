import { z } from 'zod';

/** Answer of the repost and unrepost endpoints: the new total of reposts. */
const RepostCountTypeSchema = z.strictObject({
	repostCount: z.number(),
});

export default RepostCountTypeSchema;
