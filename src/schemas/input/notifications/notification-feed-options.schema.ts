import { z } from 'zod';

const NotificationFeedOptionsSchema = z.strictObject({
	action: z.string().optional().describe('Optional cursor action.'),
	limit: z.number().int().min(1).max(100).optional().describe('Page size, between 1 and 100.'),
	timestamp: z.string().optional().describe('Optional cursor timestamp.'),
});

export default NotificationFeedOptionsSchema;
