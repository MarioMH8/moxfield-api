import { z } from 'zod';

/** One post or feed item of the social API. */
const SocialPostSchema = z.object({
	createdAtUtc: z.coerce.date().optional(),
	id: z.string(),
	text: z.string().optional(),
});

export default SocialPostSchema;
