import { z } from 'zod';

const PostCreateOptionsSchema = z.strictObject({
	attachmentKeys: z.array(z.string()).optional(),
	context: z.string().optional(),
	contextId: z.string().optional(),
	mentions: z.array(z.string()).optional(),
	parentPostId: z.string().optional(),
	text: z.string().min(1).regex(/\S/, { message: 'must not be blank' }),
});

export default PostCreateOptionsSchema;
