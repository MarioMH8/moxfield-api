import { z } from 'zod';

const CommentDeleteOptionsSchema = z.strictObject({
	remove: z.boolean().optional().describe('Mark the comment as removed while keeping its place in the thread.'),
});

export default CommentDeleteOptionsSchema;
