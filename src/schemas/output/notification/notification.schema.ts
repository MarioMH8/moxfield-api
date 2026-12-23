import { z } from 'zod';

/** One social notification. */
const NotificationSchema = z.object({
	createdAtUtc: z.coerce.date().optional(),
	id: z.string(),
	read: z.boolean().optional(),
	type: z.string().optional(),
});

export default NotificationSchema;
