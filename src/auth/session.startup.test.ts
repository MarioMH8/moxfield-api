import { STARTUP_URL, USER_ID } from '@test/support';
import { describe, expect, it } from 'bun:test';

import CloudflareBlockedError from '../error/cloudflare-blocked.error';
import MoxfieldError from '../error/moxfield.error';
import RateLimitedMoxfieldError from '../error/rate-limited.error';
import UnauthenticatedMoxfieldError from '../error/unauthenticated.error';
import type { FetcherType } from '../fetcher';
import MoxfieldSession from './session';

interface RecordedCall {
	body: string;
	headers: Headers;
	url: string;
}

type Responder = (call: RecordedCall) => Promise<Response> | Response;

function scriptedFetcher(responder: Responder): { calls: RecordedCall[]; fetcher: FetcherType } {
	const calls: RecordedCall[] = [];
	const fetcher = ((input: Request | string | URL, init?: RequestInit) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		const call = {
			body: typeof init?.body === 'string' ? init.body : '',
			headers: new Headers(init?.headers),
			url,
		};
		calls.push(call);

		return Promise.resolve(responder(call));
	}) as unknown as FetcherType;

	return { calls, fetcher };
}

function startupResponse(refresh: Record<string, unknown> = {}): Response {
	const accessTokenKey = 'access_token';
	const refreshTokenKey = 'refresh_token';

	return Response.json({
		refresh: {
			[accessTokenKey]: 'sanitized-access-token',
			expiration: new Date(Date.now() + 900_000).toISOString(),
			[refreshTokenKey]: 'sanitized-refresh-token',
			user_name: 'MoxfieldTester',
			...refresh,
		},
	});
}

async function rejection(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the session to reject');
}

describe('MoxfieldSession.startup', () => {
	it('bootstraps with the refresh cookie and the web client body', async () => {
		const { calls, fetcher } = scriptedFetcher(() => startupResponse());
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		await session.startup();

		expect(calls).toHaveLength(1);
		expect(calls[0]?.url).toBe(STARTUP_URL);
		expect(calls[0]?.headers.get('cookie')).toBe(`refresh_token=refresh; refresh_token_${USER_ID}=refresh`);
		expect(calls[0]?.headers.get('x-moxfield-version')).toBe('2026.12.11.2');
		expect(calls[0]?.headers.get('origin')).toBe('https://moxfield.com');
		expect(calls[0]?.headers.get('accept')).toBe('application/json, text/plain, */*');
		expect(calls[0]?.body).toBe(JSON.stringify({ ignoreCookie: false, isAppLogin: false }));
	});

	it('adopts the bearer token and its expiration', async () => {
		const { fetcher } = scriptedFetcher(() => startupResponse());
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		await session.startup();

		expect(await session.headers()).toEqual({
			authorization: 'Bearer sanitized-access-token',
			'x-session-user': USER_ID,
		});
	});

	it('reports the rotated refresh token once', async () => {
		const rotated: string[] = [];
		const { calls, fetcher } = scriptedFetcher(() => startupResponse());
		const session = new MoxfieldSession(fetcher, {
			onRefresh: token => {
				rotated.push(token);
			},
			refreshToken: 'original',
			userId: USER_ID,
		});

		await session.startup();
		await session.startup();

		expect(rotated).toEqual(['sanitized-refresh-token']);
		expect(calls[1]?.headers.get('cookie')).toBe(
			`refresh_token=sanitized-refresh-token; refresh_token_${USER_ID}=sanitized-refresh-token`
		);
	});

	it('accepts an expiration the reader already rebuilt into a Date', async () => {
		const { fetcher } = scriptedFetcher(() => startupResponse({ expiration: new Date(Date.now() + 900_000) }));
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		await session.startup();

		expect(await session.headers()).toMatchObject({ authorization: 'Bearer sanitized-access-token' });
	});

	it('throws UnauthenticatedMoxfieldError without a refresh token', async () => {
		const { calls, fetcher } = scriptedFetcher(() => startupResponse());
		const session = new MoxfieldSession(fetcher, { accessToken: 'token', userId: USER_ID });

		expect(await rejection(() => session.startup())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(calls).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the answer is not an object', async () => {
		const { fetcher } = scriptedFetcher(
			() => new Response('null', { headers: { 'content-type': 'application/json' } })
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		expect(await rejection(() => session.startup())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('throws UnauthenticatedMoxfieldError when the answer carries no token', async () => {
		const { fetcher } = scriptedFetcher(() => Response.json({ refresh: {} }));
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		expect(await rejection(() => session.startup())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('throws UnauthenticatedMoxfieldError when Moxfield rejects the cookie', async () => {
		const { fetcher } = scriptedFetcher(() =>
			Response.json({ '': ['A refresh token is required.'] }, { status: 401, statusText: 'Unauthorized' })
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'stale', userId: USER_ID });

		expect(await rejection(() => session.startup())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('maps a Cloudflare HTML 403 startup to CloudflareBlockedError, not an auth error', async () => {
		const { fetcher } = scriptedFetcher(
			() =>
				new Response('<!DOCTYPE html><title>Attention Required! | Cloudflare</title>', {
					headers: { 'content-type': 'text/html; charset=UTF-8' },
					status: 403,
				})
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		const error = await rejection(() => session.startup());

		expect(error).toBeInstanceOf(CloudflareBlockedError);
		expect(error).not.toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toContain('MOXFIELD_PROXY_URL');
	});

	it('maps a rate-limited startup to RateLimitedMoxfieldError', async () => {
		const { fetcher } = scriptedFetcher(
			() => new Response('slow down', { headers: { 'Retry-After': '11' }, status: 429 })
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		const error = await rejection(() => session.startup());

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(11);
	});

	it('keeps the server error when the startup endpoint fails', async () => {
		const { fetcher } = scriptedFetcher(
			() => new Response('boom', { status: 500, statusText: 'Internal Server Error' })
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		const error = await rejection(() => session.startup());

		expect(error).toBeInstanceOf(MoxfieldError);
		expect(error).not.toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
