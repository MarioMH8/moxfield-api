import { z } from 'zod';

/**
 * One social notification group. Moxfield groups related notifications under
 * `notification-group` entries with a summary and the individual `items`.
 * The object is intentionally open (`z.object`) because new notification
 * types can carry extra fields.
 */
const NotificationSchema = z.object({
	content: z.string().optional(),
	createdAtUtc: z.coerce.date().optional(),
	deck: z.record(z.string(), z.unknown()).optional(),
	id: z.string(),
	isRead: z.boolean().optional(),
	itemCount: z.number().optional(),
	items: z.array(z.record(z.string(), z.unknown())).optional(),
	notificationType: z.string().optional(),
	timestamp: z.number().optional(),
	type: z.string().optional(),
	version: z.number().optional(),
});

export default NotificationSchema;
