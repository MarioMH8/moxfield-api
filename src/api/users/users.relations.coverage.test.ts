import { userBlocked, userDashboard, userFollowers, userFollowing, userFollows, userMuted } from '@test/fixtures';
import { captureError, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';

describe('user relations coverage on the strict entrypoint', () => {
	it('validates follows, blocked and muted on strict', async () => {
		const users = createStrictApi({ auth: { accessToken: 'token', userId: 'APbWA' } }).users;

		expect(await users.follows()).toEqual(userFollows);
		const blocked = await users.blocked();
		const muted = await users.muted();

		expect(blocked.map(entry => entry.id)).toEqual(userBlocked.map(entry => entry.id));
		expect(muted.map(entry => entry.id)).toEqual(userMuted.map(entry => entry.id));
		expect(requestedUrl(0).pathname).toBe('/v1/users/follows');
		expect(requestedUrl(1).pathname).toBe('/v1/users/blocked');
		expect(requestedUrl(2).pathname).toBe('/v1/users/muted');
	});

	it('validates follower pages and dashboard on strict', async () => {
		const users = createStrictApi().users;

		expect(await users.followers('MarioMH', { pageNumber: 1, pageSize: 2 })).toEqual(userFollowers);
		expect(await users.following('MarioMH', { pageNumber: 1, pageSize: 2 })).toEqual(userFollowing);
		const dashboard = await users.dashboard({ allPageSize: 1, followingPageSize: 1 });
		expect(dashboard.followingDecks.totalResults).toBe(userDashboard.followingDecks.totalResults);
		expect(dashboard.followingDecks.data[0]?.id).toBe(userDashboard.followingDecks.data[0]?.id);

		expect(requestedUrl(0).pathname).toBe('/v1/users/MarioMH/followers');
		expect(requestedUrl(1).pathname).toBe('/v1/users/MarioMH/following');
		expect(requestedUrl(2).pathname).toBe('/v2/dashboards/user');
	});

	it('rejects authenticated relation reads without a session', async () => {
		const anonymous = createStrictApi().users;

		expect(await captureError(() => anonymous.follows())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.blocked())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.muted())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('rejects invalid pagination and dashboard page sizes before sending', async () => {
		const users = createStrictApi().users;

		expect(await captureError(() => users.followers(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => users.following('MarioMH', { pageNumber: 0 }))).toBeInstanceOf(TypeError);
		expect(await captureError(() => users.dashboard({ allPageSize: 0 }))).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});
});
