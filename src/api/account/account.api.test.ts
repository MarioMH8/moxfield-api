import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { accountContext, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import MoxfieldSession from '../../auth/session';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { AccountContextSchema } from '../../schema';
import AccountApi from './account.api';

const BASE = 'https://api2.moxfield.com';
const STARTUP_URL = `${BASE}/v1/startup/authenticated`;
const USER_ID = 'APbWA';

function authenticated(rotated: string[] = []): { api: AccountApi; session: MoxfieldSession } {
	const session = new MoxfieldSession(fetch, {
		onRefresh: token => {
			rotated.push(token);
		},
		refreshToken: 'refresh',
		userId: USER_ID,
	});

	return { api: new AccountApi(new JsonReader(), session), session };
}

function lastRequest(): Request {
	const request = requests.at(-1);
	if (request === undefined) {
		throw new TypeError('expected a recorded request');
	}

	return request;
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

describe('AccountApi.startup', () => {
	it('bootstraps the account context with the refresh cookie', async () => {
		const { api } = authenticated();

		const context = await api.startup();

		expect(requests).toHaveLength(1);
		expect(lastRequest().url).toBe(STARTUP_URL);
		expect(lastRequest().method).toBe('POST');

		const request = lastRequest();
		expect(request.headers.get('cookie')).toBe(`refresh_token=refresh; refresh_token_${USER_ID}=refresh`);
		expect(request.headers.get('content-type')).toBe('application/json');
		expect(request.headers.has('authorization')).toBe(false);

		expect(context.refresh.user_name).toBe('MoxfieldTester');
		expect(context.refresh.permissions).toEqual(['adult']);
		expect(context.refresh.expiration).toBeInstanceOf(Date);
		expect(context.follows.following).toEqual({ friendone: true, friendtwo: false });
		expect(context.wishList.deck.publicId).toBe('wish-list-public-id');
		expect(context.wishList.viewerInfo.isOwner).toBe(true);
		expect(context.allLists.gameChangers).toEqual({ 'card-03': true });
		expect(context.commanderBrackets.rulesVersion).toBe(2);
		expect(context.muted).toEqual([]);
	});

	it('sends the body Moxfield expects from the web client', async () => {
		const { api } = authenticated();

		await api.startup();

		expect(await lastRequest().text()).toBe(JSON.stringify({ ignoreCookie: false, isAppLogin: false }));
	});

	it('adopts the fresh bearer token the answer carries', async () => {
		const { api, session } = authenticated();

		await api.startup();

		expect(await session.headers()).toEqual({
			authorization: 'Bearer sanitized-access-token',
			'x-session-user': USER_ID,
		});
		expect(requests).toHaveLength(1);
	});

	it('reports the rotated refresh token', async () => {
		const rotated: string[] = [];
		const { api } = authenticated(rotated);

		await api.startup();

		expect(rotated).toEqual(['sanitized-refresh-token']);
	});

	it('uses the rotated token on the next credential request', async () => {
		const rotated: string[] = [];
		const { api, session } = authenticated(rotated);

		await api.startup();
		await session.startup();

		expect(lastRequest().headers.get('cookie')).toBe(
			`refresh_token=sanitized-refresh-token; refresh_token_${USER_ID}=sanitized-refresh-token`
		);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const api = new AccountApi(new JsonReader());

		const error = await captureError(() => api.startup());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the session holds no refresh token', async () => {
		const api = new AccountApi(
			new JsonReader(),
			new MoxfieldSession(fetch, { accessToken: 'token', userId: USER_ID })
		);

		const error = await captureError(() => api.startup());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when Moxfield rejects the cookie', async () => {
		network.use(http.post(STARTUP_URL, () => new HttpResponse('', { status: 401 })));

		const { api } = authenticated();

		const error = await captureError(() => api.startup());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('AccountApi.logout', () => {
	function withSession(): { api: AccountApi; session: MoxfieldSession } {
		const session = new MoxfieldSession(fetch, { accessToken: 'token', userId: USER_ID });

		return { api: new AccountApi(new JsonReader(fetch, session), session), session };
	}

	it('closes the current session', async () => {
		const { api } = withSession();

		await api.logout();

		expect(requests).toHaveLength(1);
		expect(lastRequest().url).toBe(`${BASE}/v2/account/logout`);
		expect(lastRequest().method).toBe('POST');
		expect(lastRequest().headers.get('authorization')).toBe('Bearer token');
		expect(await lastRequest().json()).toEqual({ userId: USER_ID });
	});

	it('revokes every session of the account', async () => {
		const { api } = withSession();

		await api.logoutEverywhere();

		expect(requests).toHaveLength(1);
		expect(lastRequest().url).toBe(`${BASE}/v1/account/logout-everywhere`);
		expect(lastRequest().headers.get('authorization')).toBe('Bearer token');
		expect(await lastRequest().json()).toEqual({ userId: USER_ID });
	});

	it('reads the empty answer of a logout on the strict entrypoint', async () => {
		const session = new MoxfieldSession(fetch, { accessToken: 'token', userId: USER_ID });
		const api = new AccountApi(new StrictReader(fetch, session), session);

		expect(await api.logout()).toBeUndefined();
		expect(requests).toHaveLength(1);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const api = new AccountApi(new JsonReader());

		expect(await captureError(() => api.logout())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => api.logoutEverywhere())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when Moxfield rejects the session', async () => {
		network.use(http.post(`${BASE}/v2/account/logout`, () => new HttpResponse('', { status: 401 })));

		const { api } = withSession();

		expect(await captureError(() => api.logout())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('account context schema', () => {
	it('parses a recorded startup answer', () => {
		const result = AccountContextSchema.safeParse(accountContext);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.refresh.user_name).toBe('MoxfieldTester');
			expect(result.data.wishList.deck.name).toBe('Wish List');
			expect(Object.keys(result.data.allLists).toSorted((left, right) => left.localeCompare(right))).toEqual([
				'extraTurns',
				'gameChangers',
				'massLandDenial',
				'tutors',
			]);
		}
	});

	it('rejects an answer without the session', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'refresh')).success).toBe(false);
	});

	it('rejects an answer without the Commander card lists', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'allLists')).success).toBe(false);
	});

	it('rejects a session without its permissions', () => {
		const refresh = without(accountContext.refresh, 'permissions');

		expect(AccountContextSchema.safeParse({ ...accountContext, refresh }).success).toBe(false);
	});

	it('rejects an answer without the Commander bracket data', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'commanderBrackets')).success).toBe(false);
	});

	it('rejects an answer without the muted users list', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'muted')).success).toBe(false);
	});

	it('rejects a wish list without the viewer state', () => {
		const wishList = without(accountContext.wishList, 'viewerInfo');

		expect(AccountContextSchema.safeParse({ ...accountContext, wishList }).success).toBe(false);
	});

	it('rejects the removed check_promos flag', () => {
		const refresh = { ...accountContext.refresh, check_promos: true };

		expect(AccountContextSchema.safeParse({ ...accountContext, refresh }).success).toBe(false);
	});

	it('parses a muted user entry', () => {
		const muted = [
			{
				id: 'muted-01',
				mutedAtUtc: '2026-10-01T10:00:00.000Z',
				user: { badges: [], displayName: undefined, profileImageUrl: undefined, userName: 'muted-tester' },
			},
		];

		const result = AccountContextSchema.safeParse({ ...accountContext, muted });

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.muted.at(0)?.mutedAtUtc).toBeInstanceOf(Date);
			expect(result.data.muted.at(0)?.user.userName).toBe('muted-tester');
		}
	});
});
