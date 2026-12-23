import { feedPage, notificationPage, notificationPreferences, unreadCount } from '@test/fixtures';
import { BASE, captureError, createApi, createStrictApi, lastRequest, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

const SOCIAL = 'https://social-api.moxfield.com';

describe('NotificationsApi', () => {
	it('lists notifications and reads the unread count with a session', async () => {
		const notifications = createApi({ auth: TEST_AUTH }).notifications;

		const page = await notifications.list({ action: 'render', limit: 10, timestamp: '2026-12-20' });
		const unread = await notifications.unreadCount();

		expect(page.data.map(item => item.id)).toEqual(notificationPage.data.map(item => item.id));
		expect(page.data[0]?.createdAtUtc).toBeInstanceOf(Date);
		expect(unread).toBe(unreadCount);
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/notifications?limit=10&action=render&timestamp=2026-12-20`);
		expect(requests.at(1)?.url).toBe(`${SOCIAL}/notifications/unread-count`);
		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
	});

	it('validates on strict and requires a session', async () => {
		const strict = createStrictApi({ auth: TEST_AUTH }).notifications;
		const strictPage = await strict.list();
		expect(strictPage.data.length).toBe(1);

		const anonymous = createApi().notifications;
		expect(await captureError(() => anonymous.list())).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.unreadCount())).toBeInstanceOf(Error);
		expect(requests).toHaveLength(1);
	});
});

describe('NotificationsApi writes', () => {
	it('marks all notifications read and saves preferences', async () => {
		const notifications = createApi({ auth: TEST_AUTH }).notifications;

		await notifications.markAllRead();
		await notifications.setPreferences(notificationPreferences);

		expect(requests.at(0)?.url).toBe(`${SOCIAL}/notifications/mark-as-read/all`);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(1)?.url).toBe(`${BASE}/v1/notifications/preferences`);
		expect(requests.at(1)?.method).toBe('PUT');
		expect(await requests.at(1)?.json()).toEqual(notificationPreferences);
	});

	it('requires a session', async () => {
		const anonymous = createApi().notifications;

		expect(await captureError(() => anonymous.markAllRead())).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.setPreferences(notificationPreferences))).toBeInstanceOf(Error);
	});
});

describe('FeedApi', () => {
	it('reads the timeline and a deck feed', async () => {
		const api = createApi({ auth: TEST_AUTH });

		const timeline = await api.feed.timeline({ limit: 5 });
		const deck = await api.feed.deck('oEWXWHM5eEGMmopExLWRCA', { limit: 5, timestamp: 'now' });

		expect(timeline.data.map(item => item.id)).toEqual(feedPage.data.map(item => item.id));
		expect(deck.data.map(item => item.id)).toEqual(feedPage.data.map(item => item.id));
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/feeds/timeline?limit=5`);
		expect(requests.at(1)?.url).toBe(`${SOCIAL}/feeds/context/decks/oEWXWHM5eEGMmopExLWRCA?limit=5&timestamp=now`);
		expect(lastRequest().method).toBe('GET');
	});

	it('throws without a session only for the timeline', async () => {
		const anonymous = createApi();

		expect(await captureError(() => anonymous.feed.timeline())).toBeInstanceOf(Error);
		const publicFeed = await anonymous.feed.deck('oEWXWHM5eEGMmopExLWRCA');
		expect(publicFeed.data.length).toBe(1);
	});
});
