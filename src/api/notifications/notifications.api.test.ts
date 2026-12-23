import { notificationPage, unreadCount } from '@test/fixtures';
import { captureError, createApi, createStrictApi, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';

const SOCIAL = 'https://api2.moxfield.com';

describe('NotificationsApi', () => {
	it('lists notifications and reads the unread count with a session', async () => {
		const notifications = createApi({ auth: TEST_AUTH }).notifications;

		const page = await notifications.list({ action: 'render', limit: 10, timestamp: '2026-12-20' });
		const unread = await notifications.unreadCount();

		expect(page.data.map(item => item.id)).toEqual(notificationPage.data.map(item => item.id));
		expect(page.data[0]?.createdAtUtc).toBeInstanceOf(Date);
		expect(page.data[0]?.notificationType).toBe('deckLiked');
		expect(page.data[0]?.isRead).toBe(true);
		expect(page.unreadCount).toBe(notificationPage.unreadCount);
		expect(unread).toEqual(unreadCount);
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/notifications?limit=10&action=render&timestamp=2026-12-20`);
		expect(requests.at(1)?.url).toBe(`${SOCIAL}/notifications/unread-count`);
		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
	});

	it('validates on strict and requires a session', async () => {
		const strict = createStrictApi({ auth: TEST_AUTH }).notifications;
		const strictPage = await strict.list();
		expect(strictPage.data.length).toBe(1);

		const anonymous = createApi().notifications;
		expect(await captureError(() => anonymous.list())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unreadCount())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(1);
	});
});
