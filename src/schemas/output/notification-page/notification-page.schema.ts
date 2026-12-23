import { z } from 'zod';

import { NotificationSchema } from '../notification';

/** A page of notifications returned by the social API. */
const NotificationPageSchema = z.strictObject({
	data: z.array(NotificationSchema),
	unreadCount: z.number(),
});

export default NotificationPageSchema;
