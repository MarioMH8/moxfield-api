import { feedPage, notificationPage, notificationPreferences, unreadCount } from '@test/fixtures';
import { BASE, captureError, createApi, createStrictApi, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';

const API = 'https://api2.moxfield.com';
const SOCIAL = 'https://social-api.moxfield.com';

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
		expect(requests.at(0)?.url).toBe(`${API}/notifications?limit=10&action=render&timestamp=2026-12-20`);
		expect(requests.at(1)?.url).toBe(`${API}/notifications/unread-count`);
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

describe('FeedApi', () => {
	it('reads the timeline and a deck feed', async () => {
		const api = createApi({ auth: TEST_AUTH });

		const timeline = await api.feed.timeline({ limit: 5 });
		const deck = await api.feed.deck('oEWXWHM5eEGMmopExLWRCA', { limit: 5, timestamp: 'now' });

		expect(timeline.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
		expect(deck.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/feeds/timeline?limit=5`);
		expect(requests.at(1)?.url).toBe(`${SOCIAL}/feeds/context/decks/oEWXWHM5eEGMmopExLWRCA?limit=5&timestamp=now`);
	});

	it('throws without a session only for the timeline', async () => {
		const anonymous = createApi();

		expect(await captureError(() => anonymous.feed.timeline())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		const publicFeed = await anonymous.feed.deck('oEWXWHM5eEGMmopExLWRCA');
		expect(publicFeed.feed.length).toBe(1);
	});
});

describe('NotificationsApi writes', () => {
	it('marks all notifications read with a session', async () => {
		const notifications = createApi({ auth: TEST_AUTH }).notifications;

		expect(await notifications.markAllRead()).toBeUndefined();
		expect(requests.at(0)?.url).toBe(`${API}/notifications/mark-as-read/all`);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
	});

	it('saves notification preferences with the shared shape', async () => {
		const notifications = createApi({ auth: TEST_AUTH }).notifications;

		expect(await notifications.setPreferences(notificationPreferences)).toBeUndefined();
		expect(requests.at(0)?.url).toBe(`${BASE}/v1/notifications/preferences`);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(await requests.at(0)?.json()).toEqual(notificationPreferences);
	});

	it('rejects invalid preferences on strict before sending', async () => {
		const strict = createStrictApi({ auth: TEST_AUTH }).notifications;

		expect(await captureError(() => strict.setPreferences([{ notificationType: 'x' }] as never))).toBeInstanceOf(
			Error
		);
		expect(requests).toHaveLength(0);
	});

	it('requires a session', async () => {
		expect(await captureError(() => createApi().notifications.markAllRead())).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(
			await captureError(() => createApi().notifications.setPreferences(notificationPreferences))
		).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
