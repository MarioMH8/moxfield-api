import { z } from 'zod';

/** Unread notification badge count returned by the social API. */
const UnreadNotificationCountTypeSchema = z.strictObject({
	unreadCount: z.number(),
});

export default UnreadNotificationCountTypeSchema;
