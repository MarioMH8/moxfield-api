import { describe, expect, it } from 'bun:test';

import { requests, userProfile, userSearch, userTop } from '../../../test/fixtures';
import JsonReader from '../../reader/json.reader';
import type { BadgeType, UserProfileType, UserSearchType, UserTopType } from '../../schema';
import { BadgeSchema, UserProfileSchema, UserSearchSchema, UserSummarySchema, UserTopSchema } from '../../schema';
import UsersApi from './users.api';

const BASE = 'https://api2.moxfield.com';
const SEARCH_URL = `${BASE}/v2/users/search-sfw`;

const api = new UsersApi(new JsonReader());

function requestedUrl(index: number): URL {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

function without(value: Record<string, unknown> | undefined, key: string): Record<string, unknown> {
	if (value === undefined) {
		throw new TypeError(`expected an object with a ${key} property`);
	}

	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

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
		expect(UserSummarySchema.safeParse(without(userSearch.data[0], 'displayName')).success).toBe(false);
	});

	it('rejects a search page missing a required field', () => {
		expect(UserSearchSchema.safeParse(without(userSearch, 'totalPages')).success).toBe(false);
	});

	it('rejects a top payload missing a required field', () => {
		expect(UserTopSchema.safeParse(without(userTop, 'spotlightUser')).success).toBe(false);
	});
});
