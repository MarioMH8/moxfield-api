import { z } from 'zod';

import { NotificationSchema } from '../notification';

/** A page or list of notifications returned by the social API. */
const NotificationPageSchema = z.strictObject({
	data: z.array(NotificationSchema),
	hasMore: z.boolean().optional(),
});

export default NotificationPageSchema;
