import { accountContext, notificationPreferences } from '@test/fixtures';
import network from '@test/setup';
import { BASE, createStrictApi, TEST_AUTH, USER_ID } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { AccountContextSchema, NotificationPreferencesSchema } from '../../schemas/output';

const PREFERENCES_URL = `${BASE}/v1/notifications/preferences`;

describe('profile and preferences coverage on the strict entrypoint', () => {
	it('validates the notification preferences fixture', async () => {
		const preferences = await createStrictApi({ auth: TEST_AUTH }).account.notificationPreferences();

		expect(preferences).toHaveLength(notificationPreferences.length);
		expect(preferences[0]?.notificationType).toBe('deckComment');
		expect(NotificationPreferencesSchema.safeParse(preferences).success).toBe(true);
	});

	it('validates the account context and its preference sections', async () => {
		const context = await createStrictApi({
			auth: { refreshToken: 'refresh', userId: USER_ID },
		}).account.startup();

		expect(AccountContextSchema.safeParse(context).success).toBe(true);
		expect(context.refresh.preferences.collectionStyle).toBe('visual');
		expect(context.refresh.view_settings.viewMode).toBe('table');
		expect(context.refresh.collectionVisibility).toBe('unlisted');
		expect(context.refresh.mature_content_pref).toBe('noMatureContent');
	});

	it('rejects a notification preference with an unknown field on strict', async () => {
		network.use(
			http.get(PREFERENCES_URL, () => Response.json([{ ...notificationPreferences[0], unexpected: true }]))
		);

		let isFailed = false;
		try {
			await createStrictApi({ auth: TEST_AUTH }).account.notificationPreferences();
		} catch {
			isFailed = true;
		}

		expect(isFailed).toBe(true);
	});

	it('rejects a fixture missing a required preference flag', () => {
		expect(accountContext.refresh.preferences).toBeDefined();
		expect(NotificationPreferencesSchema.safeParse([{}]).success).toBe(false);
	});
});
