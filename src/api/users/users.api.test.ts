import {
	userBlocked,
	userDashboard,
	userFollow,
	userFollowers,
	userFollowing,
	userFollows,
	userMuted,
	userProfile,
	userSearch,
	userTop,
} from '@test/fixtures';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	requestedUrl,
	requests,
	TEST_AUTH,
	without,
} from '@test/support';
import { describe, expect, it } from 'bun:test';

import type { BadgeType, UserProfileType, UserSearchType, UserTopType } from '../../schemas/output';
import {
	BadgeSchema,
	UserBlockedEntrySchema,
	UserDashboardSchema,
	UserFollowsMapSchema,
	UserMutedEntrySchema,
	UserProfileSchema,
	UserRelationPageSchema,
	UserSearchSchema,
	UserSummarySchema,
	UserTopSchema,
} from '../../schemas/output';

const SEARCH_URL = `${BASE}/v2/users/search-sfw`;

const api = createApi().users;

describe('UsersApi', () => {
	it('parses a profile from findById', async () => {
		const profile: UserProfileType = await api.findById('Au57inC');

		expect(requestedUrl(0).pathname).toBe('/v1/users/Au57inC');
		expect(profile.userName).toBe('Au57inC');
		expect(profile.followerCount).toBe(84);
		expect(profile.wishListVisibility).toBe('private');
		expect(profile.userSinceUtc).toBeInstanceOf(Date);
		expect(profile.badges).toHaveLength(1);
		expect(profile.badges[0]?.key).toBe('level-1');
		expect(profile.badges[0]?.createdAtUtc).toBeInstanceOf(Date);
	});

	it('encodes the user name in the profile URL', async () => {
		await api.findById('Some User');

		expect(requestedUrl(0).pathname).toBe('/v1/users/Some%20User');
		expect(requests.at(0)?.url).toBe(`${BASE}/v1/users/Some%20User`);
	});

	it('builds the expected search URL and paginates', async () => {
		const page: UserSearchType = await api.search('aur', { pageNumber: 2, pageSize: 3 });

		expect(requestedUrl(0).href).toBe(`${SEARCH_URL}?filter=aur&pageNumber=2&pageSize=3`);
		expect(requestedUrl(0).pathname).toBe('/v2/users/search-sfw');
		expect(page.pageNumber).toBe(2);
		expect(page.pageSize).toBe(3);
		expect(page.totalPages).toBe(1434);
		expect(page.totalResults).toBe(4301);
		expect(page.data.map(user => user.userName)).toEqual(['Aur', 'auroraknights', 'aureliatheangel']);
		expect(page.data[2]?.profileImageUrl).toBe('https://assets.moxfield.net/profile/profile-1-abc');
	});

	it('omits pagination parameters when they are not provided', async () => {
		await api.search('aur');

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.get('filter')).toBe('aur');
		expect(parameters.has('pageNumber')).toBe(false);
		expect(parameters.has('pageSize')).toBe(false);
	});

	it('rejects a filter shorter than 3 characters without making a request', async () => {
		const error = await captureError(() => api.search('au'));

		expect(error).toBeInstanceOf(Error);
		expect(String(error)).toContain('at least 3 characters');
		expect(requests).toHaveLength(0);
	});

	it('rejects an empty user name without making a request', async () => {
		const error = await captureError(() => api.findById(' '.repeat(3)));

		expect(error).toBeInstanceOf(Error);
		expect(String(error)).toContain('username must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('parses the four top-user lists, including the spotlight profile', async () => {
		const top: UserTopType = await api.top();

		expect(requestedUrl(0).pathname).toBe('/v2/users/top');
		expect(top.topNewestUsers).toHaveLength(1);
		expect(top.topViewedUsers[0]?.userName).toBe('WizardsOfTheCoast');
		expect(top.topFollowedUsers[0]?.badges).toEqual(['creator', 'pro']);
		expect(top.spotlightUser.userName).toBe('WizardsOfTheCoast');
		expect(top.spotlightUser.badges[0]?.createdAtUtc).toBeInstanceOf(Date);
	});
});

describe('UsersApi relations', () => {
	it('reads the follow map with a session and validates it on strict', async () => {
		const users = createApi({ auth: TEST_AUTH }).users;

		expect(await users.follows()).toEqual(userFollows);
		expect(requestedUrl(0).pathname).toBe('/v1/users/follows');
		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
		expect(UserFollowsMapSchema.safeParse(userFollows).success).toBe(true);
		const strictFollows = await createStrictApi({ auth: TEST_AUTH }).users.follows();
		expect(strictFollows.following).toEqual(userFollows.following);
	});

	it('reads blocked and muted lists with a session', async () => {
		const users = createApi({ auth: TEST_AUTH }).users;

		const blocked = await users.blocked();
		const muted = await users.muted();
		expect(blocked.map(entry => entry.id)).toEqual(userBlocked.map(entry => entry.id));
		expect(blocked[0]?.blockedAtUtc).toBeInstanceOf(Date);
		expect(muted.map(entry => entry.id)).toEqual(userMuted.map(entry => entry.id));
		expect(muted[0]?.mutedAtUtc).toBeInstanceOf(Date);
		expect(requestedUrl(0).pathname).toBe('/v1/users/blocked');
		expect(requestedUrl(1).pathname).toBe('/v1/users/muted');
		expect(UserBlockedEntrySchema.safeParse(userBlocked[0]).success).toBe(true);
		expect(UserMutedEntrySchema.safeParse(userMuted[0]).success).toBe(true);
	});

	it('reads followers and following pages without a session', async () => {
		const users = createApi().users;

		const followers = await users.followers('MarioMH', { pageNumber: 1, pageSize: 2 });
		const following = await users.following('MarioMH', { pageNumber: 1, pageSize: 2 });

		expect(followers).toEqual(userFollowers);
		expect(following).toEqual(userFollowing);
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/users/MarioMH/followers?pageNumber=1&pageSize=2`);
		expect(requestedUrl(1).href).toBe(`${BASE}/v1/users/MarioMH/following?pageNumber=1&pageSize=2`);
		expect(UserRelationPageSchema.safeParse(userFollowers).success).toBe(true);
	});

	it('reads the dashboard with page sizes', async () => {
		const dashboard = await createApi().users.dashboard({ allPageSize: 1, followingPageSize: 1 });

		expect(dashboard.followingDecks.totalResults).toBe(userDashboard.followingDecks.totalResults);
		expect(dashboard.followingDecks.data[0]?.id).toBe(userDashboard.followingDecks.data[0]?.id);
		expect(requestedUrl(0).href).toBe(`${BASE}/v2/dashboards/user?allPageSize=1&followingPageSize=1`);
		expect(UserDashboardSchema.safeParse(userDashboard).success).toBe(true);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const anonymous = createApi().users;

		expect(await captureError(() => anonymous.follows())).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.blocked())).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.muted())).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});
});

describe('UsersApi relation writes', () => {
	it('follows and unfollows a user', async () => {
		const users = createApi({ auth: TEST_AUTH }).users;

		const followed = await users.follow('MarioMH');
		await users.unfollow('MarioMH');
		await users.block('MarioMH');
		await users.unblock('kylx0');
		await users.mute('MarioMH');
		await users.unmute('MarioMH');

		expect(followed).toEqual(userFollow);
		expect(requests.at(0)?.url).toBe(`${BASE}/v1/users/follow/MarioMH`);
		expect(requests.at(1)?.url).toBe(`${BASE}/v1/users/unfollow/MarioMH`);
		expect(requests.at(2)?.url).toBe(`${BASE}/v1/users/MarioMH/block`);
		expect(requests.at(3)?.url).toBe(`${BASE}/v1/users/blocked/kylx0`);
		expect(requests.at(4)?.url).toBe(`${BASE}/v1/users/MarioMH/mute`);
		expect(requests.at(5)?.url).toBe(`${BASE}/v1/users/muted/MarioMH`);
		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
	});

	it('requires a session and rejects blank names', async () => {
		const anonymous = createApi().users;

		expect(await captureError(() => anonymous.follow('MarioMH'))).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.unfollow('MarioMH'))).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.block('MarioMH'))).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.unblock('kylx0'))).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.mute('MarioMH'))).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.unmute('MarioMH'))).toBeInstanceOf(Error);
		const authenticated = createApi({ auth: TEST_AUTH }).users;
		expect(await captureError(() => authenticated.follow(' '))).toBeInstanceOf(TypeError);
	});
});

describe('users schemas', () => {
	it('parses a recorded profile payload', () => {
		const result = UserProfileSchema.safeParse(userProfile);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: UserProfileType = result.data;
			expect(parsed.badges[0]?.name).toBe('Level 1 Supporter');
		}
	});

	it('parses a badge payload', () => {
		const result = BadgeSchema.safeParse(userProfile.badges[0]);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: BadgeType = result.data;
			expect(parsed.key).toBe('level-1');
		}
	});

	it('rejects a badge missing a required field', () => {
		expect(BadgeSchema.safeParse(without(userProfile.badges[0], 'name')).success).toBe(false);
	});

	it('rejects a profile missing a required field', () => {
		expect(UserProfileSchema.safeParse(without(userProfile, 'followerCount')).success).toBe(false);
	});

	it('rejects a user summary missing a required field', () => {
		expect(UserSummarySchema.safeParse(without(userSearch.data[0], 'userName')).success).toBe(false);
	});

	it('rejects a search page missing a required field', () => {
		expect(UserSearchSchema.safeParse(without(userSearch, 'totalPages')).success).toBe(false);
	});

	it('rejects a top payload missing a required field', () => {
		expect(UserTopSchema.safeParse(without(userTop, 'spotlightUser')).success).toBe(false);
	});
});
