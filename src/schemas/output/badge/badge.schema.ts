import { z } from 'zod';

const BadgeSchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	description: z.string(),
	key: z.string(),
	name: z.string(),
});

export default BadgeSchema;
