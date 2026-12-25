import { accountContext, deckOverview, hubs } from '@test/fixtures';
import { BASE, USER_ID } from '@test/support';
import { describe, expect, it } from 'bun:test';

import StrictMoxfieldApi from '../moxfield-api.strict';
import MoxfieldApi from './index';

const HUBS_PAGE = {
	data: [],
	pageNumber: 1,
	pageSize: 10,
	totalPages: 0,
	totalResults: 0,
};

function recordingFetcher(calls: string[], body: unknown = HUBS_PAGE, headers: Headers[] = []): typeof fetch {
	return ((input: Request | string | URL, init?: RequestInit) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		calls.push(url);
		headers.push(new Headers(init?.headers));

		return Promise.resolve(
			Response.json(body as Record<string, unknown>, {
				headers: { 'content-type': 'application/json' },
				status: 200,
			})
		);
	}) as typeof fetch;
}

describe('MoxfieldApi transport injection', () => {
	it('uses the injected fetcher for every API module', async () => {
		const calls: string[] = [];
		const api = new MoxfieldApi({ fetcher: recordingFetcher(calls) });

		const previous = await api.hubs.list();
		const current = await api.hubs.list();

		expect(previous.totalResults).toBe(0);
		expect(current.totalResults).toBe(0);
		expect(calls).toHaveLength(2);
		expect(calls[0]).toContain('/v1/hubs');
		expect(calls[1]).toContain('/v1/hubs');
	});

	it('applies default headers with option overrides', async () => {
		const captured: Headers[] = [];
		const api = new MoxfieldApi({
			fetcher: recordingFetcher([], HUBS_PAGE, captured),
			headers: { 'Accept-Language': 'es-ES', 'x-moxfield-version': '2026.12.20.1' },
		});

		await api.hubs.list();

		expect(captured[0]?.get('x-moxfield-version')).toBe('2026.12.20.1');
		expect(captured[0]?.get('accept-language')).toBe('es-ES');
		expect(captured[0]?.get('origin')).toBe('https://moxfield.com');
	});

	it('throttles requests when the throttle option is set', async () => {
		const timestamps: number[] = [];
		const fetcher = (() => {
			timestamps.push(Date.now());

			return Promise.resolve(Response.json(HUBS_PAGE));
		}) as unknown as typeof fetch;
		const api = new MoxfieldApi({ fetcher, throttle: { maxConcurrency: 1, minIntervalMs: 20 } });

		await Promise.all([api.hubs.list(), api.hubs.list()]);

		expect(timestamps).toHaveLength(2);
		expect((timestamps[1] ?? 0) - (timestamps[0] ?? 0)).toBeGreaterThanOrEqual(15);
	});

	it('keeps the default transport when no fetcher is provided', () => {
		const api = new MoxfieldApi();

		expect(api.hubs).toBeDefined();
		expect(api.deckList).toBeDefined();
		expect(api.decks).toBeDefined();
		expect(api.comments).toBeDefined();
		expect(api.tags).toBeDefined();
	});
});

describe('MoxfieldApi auth option', () => {
	it('sends the session headers on every request', async () => {
		const captured: Headers[] = [];
		const api = new MoxfieldApi({
			auth: { accessToken: 'token', userId: USER_ID },
			fetcher: recordingFetcher([], HUBS_PAGE, captured),
		});

		await api.hubs.list();

		expect(captured[0]?.get('authorization')).toBe('Bearer token');
		expect(captured[0]?.get('x-session-user')).toBe(USER_ID);
	});

	it('stays anonymous without the auth option', async () => {
		const captured: Headers[] = [];
		const api = new MoxfieldApi({ fetcher: recordingFetcher([], HUBS_PAGE, captured) });

		await api.hubs.list();

		expect(captured[0]?.has('authorization')).toBe(false);
		expect(captured[0]?.has('x-session-user')).toBe(false);
	});

	it('keeps the session on the strict entrypoint', async () => {
		const captured: Headers[] = [];
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: USER_ID },
			fetcher: recordingFetcher([], hubs, captured),
		});

		await api.hubs.list();

		expect(captured[0]?.get('authorization')).toBe('Bearer token');
		expect(captured[0]?.get('x-session-user')).toBe(USER_ID);
	});

	it('validates the signed-in deck library on the strict entrypoint', async () => {
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: USER_ID },
			fetcher: recordingFetcher([], deckOverview),
		});

		const overview = await api.decks.list();

		expect(overview.decks).toHaveLength(5);
		expect(overview.pinnedDeckIds).toEqual(['deck-01', 'deck-05', 'deck-02']);
	});
});

/*
 *The account surface answers `204 No Content` for a logout and the context for a startup.
 */
function accountFetcher(calls: string[], startupBody: unknown = accountContext): typeof fetch {
	return ((input: Request | string | URL) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		calls.push(url);

		if (url.endsWith('/v1/startup/authenticated')) {
			return Promise.resolve(
				Response.json(startupBody as Record<string, unknown>, {
					headers: { 'content-type': 'application/json' },
				})
			);
		}

		return Promise.resolve(new Response(undefined, { status: 204 }));
	}) as typeof fetch;
}

describe('MoxfieldApi account surface', () => {
	it('starts the session on both entrypoints', async () => {
		const calls = [[] as string[], [] as string[]];

		const api = new MoxfieldApi({
			auth: { refreshToken: 'refresh', userId: USER_ID },
			fetcher: accountFetcher(calls[0] ?? []),
		});
		const strict = new StrictMoxfieldApi({
			auth: { refreshToken: 'refresh', userId: USER_ID },
			fetcher: accountFetcher(calls[1] ?? []),
		});

		const context = await api.account.startup();
		const validated = await strict.account.startup();

		expect(context.refresh.user_name).toBe('MoxfieldTester');
		expect(context.refresh.expiration).toBeInstanceOf(Date);
		expect(validated.refresh.user_name).toBe('MoxfieldTester');
		expect(validated.refresh.expiration).toBeInstanceOf(Date);
		expect(validated.commanderBrackets.gameChangerCategories['b5Xg6']).toBe('comboPieces');
		expect(validated.wishList.viewerInfo.isBookmarked).toBe(true);
		expect(calls[0]).toHaveLength(1);
		expect(calls[1]).toHaveLength(1);
	});

	it('rejects an answer the schema does not match on the strict entrypoint', async () => {
		const { refresh, ...rest } = accountContext;
		const { user_name: _userName, ...session } = refresh;
		const api = new StrictMoxfieldApi({
			auth: { refreshToken: 'refresh', userId: USER_ID },
			fetcher: accountFetcher([], { ...rest, refresh: session }),
		});

		let failure: unknown;
		try {
			await api.account.startup();
		} catch (error) {
			failure = error;
		}

		expect(failure).toBeInstanceOf(Error);
	});

	it('closes the session on the strict entrypoint', async () => {
		const calls: string[] = [];
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: USER_ID },
			fetcher: accountFetcher(calls),
		});

		await api.account.logout();
		await api.account.logoutEverywhere();

		expect(calls).toEqual([`${BASE}/v2/account/logout`, `${BASE}/v1/account/logout-everywhere`]);
	});
});
