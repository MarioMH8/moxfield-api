import { afterAll, beforeEach, describe, expect, it } from 'bun:test';

import StrictReader from '../../reader/strict.reader';
import type { BadgeType, UserProfileType, UserSearchType, UserTopType } from '../../schema';
import { BadgeSchema, UserProfileSchema, UserSearchSchema, UserSummarySchema, UserTopSchema } from '../../schema';

// eslint-disable-next-line unicorn/no-unnecessary-global-this
const originalFetch = globalThis.fetch;

const profilePayload = {
	backgroundImageType: 'none',
	badges: [
		{
			createdAtUtc: '2024-09-24T04:43:29.47Z',
			description: 'This is a Patreon supporter at the $1 tier.',
			key: 'level-1',
			name: 'Level 1 Supporter',
		},
	],
	collectionVisibility: 'private',
	deckCount: 0,
	externalSites: {},
	followerCount: 84,
	followingCount: 9,
	profile: 'Am i supposed to put something here?',
	profileImageType: 'userUploaded',
	profileImageUrl: 'https://assets.moxfield.net/profile/profile-126536-211ddf95-f6c7-4e34-bda5-d9a00e07194d',
	userName: 'Au57inC',
	userSinceUtc: '2022-02-18T00:06:22.02Z',
	wishListVisibility: 'private',
} as const;

const searchPayload = {
	data: [
		{ badges: [], displayName: 'Aur', userName: 'Aur' },
		{ badges: [], displayName: 'auroraknights', userName: 'auroraknights' },
		{
			badges: ['creator'],
			displayName: 'aureliatheangel',
			profileImageUrl: 'https://assets.moxfield.net/profile/profile-1-abc',
			userName: 'aureliatheangel',
		},
	],
	pageNumber: 2,
	pageSize: 3,
	totalPages: 1434,
	totalResults: 4301,
} as const;

const topPayload = {
	spotlightUser: {
		...profilePayload,
		backgroundImageType: 'userUploaded',
		backgroundImageUrl: 'https://assets.moxfield.net/profile/profile-bg-1025.jpg',
		displayName: 'Wizards of the Coast (by Moxfield)',
		preferredPronouns: '',
		profileImageUrl: '',
		userName: 'WizardsOfTheCoast',
	},
	topFollowedUsers: [
		{
			badges: ['creator', 'pro'],
			displayName: 'Aspiringspike',
			profileImageUrl: 'https://assets.moxfield.net/profile/profile-373203-23cb036f',
			userName: 'aspiringspike',
		},
	],
	topNewestUsers: [{ badges: [], displayName: 'LIDHOGG', userName: 'LIDHOGG' }],
	topViewedUsers: [
		{
			badges: [],
			displayName: 'Wizards of the Coast (by Moxfield)',
			profileImageUrl: 'https://assets.moxfield.net/profile/profile-1025-303d0610',
			userName: 'WizardsOfTheCoast',
		},
	],
} as const;

const state = {
	nextResponse: (): Response => {
		throw new Error('unexpected request');
	},
	requestedUrls: [] as string[],
};

// eslint-disable-next-line unicorn/no-global-object-property-assignment
globalThis.fetch = ((input: RequestInfo | URL) => {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
	state.requestedUrls.push(url);

	return Promise.resolve(state.nextResponse());
}) as typeof fetch;

const { default: UsersApiClass } = await import('./users.api');

const api = new UsersApiClass(new StrictReader());

function requestedUrl(index: number): string {
	const url = state.requestedUrls.at(index);
	if (url === undefined) {
		throw new TypeError(`expected a request URL at index ${String(index)}`);
	}

	return url;
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

function without(value: Record<string, unknown>, key: string): Record<string, unknown> {
	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

describe('UsersApi', () => {
	beforeEach(() => {
		state.requestedUrls.length = 0;
		state.nextResponse = () => {
			throw new Error('unexpected request');
		};
	});

	afterAll(() => {
		// eslint-disable-next-line unicorn/no-global-object-property-assignment
		globalThis.fetch = originalFetch;
	});

	it('parses a profile from findById', async () => {
		state.nextResponse = () => Response.json(profilePayload);

		const profile: UserProfileType = await api.findById('Au57inC');

		expect(new URL(requestedUrl(0)).pathname).toBe('/v1/users/Au57inC');
		expect(profile.userName).toBe('Au57inC');
		expect(profile.followerCount).toBe(84);
		expect(profile.wishListVisibility).toBe('private');
		expect(profile.userSinceUtc).toBeInstanceOf(Date);
		expect(profile.badges).toHaveLength(1);
		expect(profile.badges[0]?.key).toBe('level-1');
		expect(profile.badges[0]?.createdAtUtc).toBeInstanceOf(Date);
	});

	it('encodes the user name in the profile URL', async () => {
		state.nextResponse = () => Response.json(profilePayload);

		await api.findById('Some User');

		expect(new URL(requestedUrl(0)).pathname).toBe('/v1/users/Some%20User');
	});

	it('builds the expected search URL and paginates', async () => {
		state.nextResponse = () => Response.json(searchPayload);

		const page: UserSearchType = await api.search('aur', { pageNumber: 2, pageSize: 3 });

		expect(requestedUrl(0)).toBe(
			'https://api2.moxfield.com/v2/users/search-sfw?filter=aur&pageNumber=2&pageSize=3'
		);
		expect(new URL(requestedUrl(0)).pathname).toBe('/v2/users/search-sfw');
		expect(page.pageNumber).toBe(2);
		expect(page.pageSize).toBe(3);
		expect(page.totalPages).toBe(1434);
		expect(page.totalResults).toBe(4301);
		expect(page.data.map(user => user.userName)).toEqual(['Aur', 'auroraknights', 'aureliatheangel']);
		expect(page.data[2]?.profileImageUrl).toBe('https://assets.moxfield.net/profile/profile-1-abc');
	});

	it('omits pagination parameters when they are not provided', async () => {
		state.nextResponse = () => Response.json(searchPayload);

		await api.search('aur');

		const parameters = new URL(requestedUrl(0)).searchParams;
		expect(parameters.get('filter')).toBe('aur');
		expect(parameters.has('pageNumber')).toBe(false);
		expect(parameters.has('pageSize')).toBe(false);
	});

	it('rejects a filter shorter than 3 characters without making a request', async () => {
		const error = await captureError(() => api.search('au'));

		expect(error).toBeInstanceOf(Error);
		expect(String(error)).toContain('at least 3 characters');
		expect(state.requestedUrls).toHaveLength(0);
	});

	it('rejects an empty user name without making a request', async () => {
		const error = await captureError(() => api.findById(' '.repeat(3)));

		expect(error).toBeInstanceOf(Error);
		expect(String(error)).toContain('username must not be empty');
		expect(state.requestedUrls).toHaveLength(0);
	});

	it('parses the four top-user lists, including the spotlight profile', async () => {
		state.nextResponse = () => Response.json(topPayload);

		const top: UserTopType = await api.top();

		expect(new URL(requestedUrl(0)).pathname).toBe('/v2/users/top');
		expect(top.topNewestUsers).toHaveLength(1);
		expect(top.topViewedUsers[0]?.userName).toBe('WizardsOfTheCoast');
		expect(top.topFollowedUsers[0]?.badges).toEqual(['creator', 'pro']);
		expect(top.spotlightUser.userName).toBe('WizardsOfTheCoast');
		expect(top.spotlightUser.badges[0]?.createdAtUtc).toBeInstanceOf(Date);
	});
});

describe('users schemas', () => {
	it('parses a recorded profile payload', () => {
		const result = UserProfileSchema.safeParse(profilePayload);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: UserProfileType = result.data;
			expect(parsed.badges[0]?.name).toBe('Level 1 Supporter');
		}
	});

	it('parses a badge payload', () => {
		const result = BadgeSchema.safeParse(profilePayload.badges[0]);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: BadgeType = result.data;
			expect(parsed.key).toBe('level-1');
		}
	});

	it('rejects a badge missing a required field', () => {
		expect(BadgeSchema.safeParse(without(profilePayload.badges[0], 'name')).success).toBe(false);
	});

	it('rejects a profile missing a required field', () => {
		expect(UserProfileSchema.safeParse(without(profilePayload, 'followerCount')).success).toBe(false);
	});

	it('rejects a user summary missing a required field', () => {
		expect(UserSummarySchema.safeParse(without(searchPayload.data[0], 'displayName')).success).toBe(false);
	});

	it('rejects a search page missing a required field', () => {
		expect(UserSearchSchema.safeParse(without(searchPayload, 'totalPages')).success).toBe(false);
	});

	it('rejects a top payload missing a required field', () => {
		expect(UserTopSchema.safeParse(without(topPayload, 'spotlightUser')).success).toBe(false);
	});
});
