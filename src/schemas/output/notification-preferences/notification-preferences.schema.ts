import { z } from 'zod';

/**
 * One notification delivery preference of the signed-in account. The API
 * returns every channel and type as a flat list, with one boolean per channel.
 */
const NotificationPreferenceSchema = z.strictObject({
	notificationType: z.string(),
	sendBrowserPush: z.boolean(),
	sendDevicePush: z.boolean(),
	sendEmail: z.boolean(),
	subscriptionType: z.string(),
});

const NotificationPreferencesSchema = z.array(NotificationPreferenceSchema);

export default NotificationPreferencesSchema;
