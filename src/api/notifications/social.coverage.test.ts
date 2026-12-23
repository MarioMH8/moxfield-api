import { feedPage, notificationPage, unreadCount } from '@test/fixtures';
import { BASE, captureError, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';
import SOCIAL_API_BASE_URL from '../social-base-url';

const AUTH = { accessToken: 'token', userId: 'APbWA' };

describe('social host coverage on strict', () => {
	it('keeps notifications on api2 and feeds on the shared social host', async () => {
		const api = createStrictApi({ auth: AUTH });

		const notifications = await api.notifications.list();
		expect(notifications.data.map(item => item.id)).toEqual(notificationPage.data.map(item => item.id));
		expect(notifications.unreadCount).toBe(notificationPage.unreadCount);
		expect(await api.notifications.unreadCount()).toEqual(unreadCount);
		const timeline = await api.feed.timeline();
		const deck = await api.feed.deck('oEWXWHM5eEGMmopExLWRCA');
		expect(timeline.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
		expect(deck.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));

		expect(SOCIAL_API_BASE_URL).toBe('https://social-api.moxfield.com');
		expect(requestedUrl(0).origin).toBe(BASE);
		expect(requestedUrl(1).origin).toBe(BASE);
		expect(requestedUrl(2).origin).toBe(SOCIAL_API_BASE_URL);
		expect(requestedUrl(3).origin).toBe(SOCIAL_API_BASE_URL);
	});

	it('requires a session for authenticated social reads', async () => {
		const anonymous = createStrictApi();

		expect(await captureError(() => anonymous.notifications.list())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.notifications.unreadCount())).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(await captureError(() => anonymous.feed.timeline())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('keeps the deck feed public and validates its public id', async () => {
		const anonymous = createStrictApi();

		await anonymous.feed.deck('  oEWXWHM5eEGMmopExLWRCA  ');

		expect(requestedUrl(0).origin).toBe(SOCIAL_API_BASE_URL);
		expect(requestedUrl(0).pathname).toBe('/feeds/context/decks/oEWXWHM5eEGMmopExLWRCA');
		expect(await captureError(() => anonymous.feed.deck(' '))).toBeInstanceOf(TypeError);
	});
});
