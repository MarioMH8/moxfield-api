import { REFRESH_URL, USER_ID } from '@test/support';
import { describe, expect, it } from 'bun:test';

import CloudflareBlockedError from '../error/cloudflare-blocked.error';
import MoxfieldError from '../error/moxfield.error';
import RateLimitedMoxfieldError from '../error/rate-limited.error';
import UnauthenticatedMoxfieldError from '../error/unauthenticated.error';
import type { FetcherType } from '../fetcher';
import type { MoxfieldAuthOptions } from './auth.type';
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

function accessTokenResponse(token: string, headers?: Record<string, string>): Response {
	const body = { access_token: token, expiration: new Date(Date.now() + 900_000).toISOString() };

	return headers === undefined ? Response.json(body) : Response.json(body, { headers });
}

async function rejection(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the session to reject');
}

function validToken(): Response {
	return accessTokenResponse('fresh-token');
}

describe('MoxfieldSession', () => {
	it('sends the bearer token and the session user', async () => {
		const { fetcher } = scriptedFetcher(validToken);
		const session = new MoxfieldSession(fetcher, { accessToken: 'token', userId: USER_ID });

		expect(await session.headers()).toEqual({ authorization: 'Bearer token', 'x-session-user': USER_ID });
		expect(session.canRefresh).toBe(false);
	});

	it('does not refresh while the access token is still valid', async () => {
		const { calls, fetcher } = scriptedFetcher(validToken);
		const session = new MoxfieldSession(fetcher, {
			accessToken: 'token',
			expiration: new Date(Date.now() + 600_000),
			refreshToken: 'refresh',
			userId: USER_ID,
		});

		expect(await session.headers()).toMatchObject({ authorization: 'Bearer token' });
		expect(calls).toHaveLength(0);
	});

	it('renews before the first request when only the refresh token is configured', async () => {
		const { calls, fetcher } = scriptedFetcher(validToken);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		expect(session.canRefresh).toBe(true);
		expect(await session.headers()).toEqual({ authorization: 'Bearer fresh-token', 'x-session-user': USER_ID });

		expect(calls).toHaveLength(1);
		expect(calls[0]?.url).toBe(REFRESH_URL);
		expect(calls[0]?.headers.get('cookie')).toBe(`refresh_token=refresh; refresh_token_${USER_ID}=refresh`);
		expect(calls[0]?.headers.get('x-moxfield-version')).toBe('2026.12.11.2');
		expect(calls[0]?.headers.get('referer')).toBe('https://moxfield.com/');
		expect(calls[0]?.headers.get('accept')).toBe('application/json, text/plain, */*');
		expect(calls[0]?.body).toBe(JSON.stringify({ isAppLogin: false, userId: USER_ID }));
	});

	it('renews when the access token is about to expire', async () => {
		const { calls, fetcher } = scriptedFetcher(validToken);
		const session = new MoxfieldSession(fetcher, {
			accessToken: 'stale',
			expiration: new Date(Date.now() - 1000),
			refreshToken: 'refresh',
			userId: USER_ID,
		});

		expect(await session.headers()).toMatchObject({ authorization: 'Bearer fresh-token' });
		expect(calls).toHaveLength(1);
	});

	it('shares one refresh between concurrent callers', async () => {
		const { promise: gate, resolve: release } = Promise.withResolvers<boolean>();
		const { calls, fetcher } = scriptedFetcher(async () => {
			await gate;

			return validToken();
		});
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		const first = session.refresh();
		const second = session.refresh();
		const third = session.refresh();

		expect(calls).toHaveLength(1);

		release(true);
		await Promise.all([first, second, third]);

		expect(calls).toHaveLength(1);
	});

	it('reports the rotated refresh token and uses it for the next refresh', async () => {
		const rotated: string[] = [];
		const { calls, fetcher } = scriptedFetcher(() =>
			Response.json(
				{ access_token: 'first-token', expiration: new Date(Date.now() + 900_000).toISOString() },
				{
					headers: {
						'content-type': 'application/json',
						'set-cookie': `refresh_token_${USER_ID}=rotated; path=/; httponly; samesite=strict`,
					},
				}
			)
		);
		const session = new MoxfieldSession(fetcher, {
			onRefresh: token => {
				rotated.push(token);
			},
			refreshToken: 'original',
			userId: USER_ID,
		});

		await session.refresh();
		await session.refresh();

		expect(rotated).toEqual(['rotated']);
		expect(calls[1]?.headers.get('cookie')).toBe(`refresh_token=rotated; refresh_token_${USER_ID}=rotated`);
	});

	it('keeps the stored token when the refresh returns no cookie', async () => {
		const rotated: string[] = [];
		const { calls, fetcher } = scriptedFetcher(validToken);
		const session = new MoxfieldSession(fetcher, {
			onRefresh: token => {
				rotated.push(token);
			},
			refreshToken: 'original',
			userId: USER_ID,
		});

		await session.refresh();
		await session.refresh();

		expect(rotated).toEqual([]);
		expect(calls[1]?.headers.get('cookie')).toBe(`refresh_token=original; refresh_token_${USER_ID}=original`);
	});

	it('throws UnauthenticatedMoxfieldError when Moxfield rejects the refresh token', async () => {
		const { fetcher } = scriptedFetcher(() =>
			Response.json({ '': ['Invalid refresh token.'] }, { status: 400, statusText: 'Bad Request' })
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'stale', userId: USER_ID });

		expect(await rejection(() => session.refresh())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await rejection(() => session.headers())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('maps a Cloudflare HTML 403 refresh to CloudflareBlockedError', async () => {
		const { fetcher } = scriptedFetcher(
			() =>
				new Response('<!DOCTYPE html><title>Attention Required! | Cloudflare</title>', {
					headers: { 'content-type': 'text/html; charset=UTF-8' },
					status: 403,
				})
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		const error = await rejection(() => session.refresh());

		expect(error).toBeInstanceOf(CloudflareBlockedError);
		expect(error).not.toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('maps a rate-limited refresh to RateLimitedMoxfieldError', async () => {
		const { fetcher } = scriptedFetcher(
			() => new Response('slow down', { headers: { 'Retry-After': '7' }, status: 429 })
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		const error = await rejection(() => session.refresh());

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(7);
	});

	it('keeps the server error when the refresh endpoint fails', async () => {
		const { fetcher } = scriptedFetcher(
			() => new Response('boom', { status: 500, statusText: 'Internal Server Error' })
		);
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		const error = await rejection(() => session.refresh());

		expect(error).toBeInstanceOf(MoxfieldError);
		expect(error).not.toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('keeps the renewed session when onRefresh throws', async () => {
		const { fetcher } = scriptedFetcher(() =>
			accessTokenResponse('fresh-token', { 'set-cookie': `refresh_token_${USER_ID}=rotated; path=/; httponly` })
		);
		const session = new MoxfieldSession(fetcher, {
			onRefresh: () => {
				throw new Error('disk full');
			},
			refreshToken: 'original',
			userId: USER_ID,
		});

		expect(await rejection(() => session.refresh())).toHaveProperty('message', 'disk full');
		expect(await session.headers()).toMatchObject({ authorization: 'Bearer fresh-token' });
	});

	it('ignores malformed and empty Set-Cookie values', async () => {
		const { calls, fetcher } = scriptedFetcher(() =>
			accessTokenResponse('fresh-token', {
				'set-cookie': 'malformed, refresh_token_APbWA=, refresh_token=; path=/',
			})
		);
		const session = new MoxfieldSession(fetcher, {
			onRefresh: () => {
				throw new Error('should not rotate');
			},
			refreshToken: 'original',
			userId: USER_ID,
		});

		await session.refresh();

		expect(calls).toHaveLength(1);
		expect(await session.headers()).toMatchObject({ authorization: 'Bearer fresh-token' });
	});

	it('returns no headers for a session without an access token that cannot refresh', async () => {
		const { fetcher } = scriptedFetcher(validToken);
		const session = new MoxfieldSession(fetcher, { userId: USER_ID } as unknown as MoxfieldAuthOptions);

		expect(await session.headers()).toEqual({});
	});

	it('throws UnauthenticatedMoxfieldError when refreshing without a refresh token', async () => {
		const { fetcher } = scriptedFetcher(validToken);
		const session = new MoxfieldSession(fetcher, { accessToken: 'token', userId: USER_ID });

		expect(await rejection(() => session.refresh())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('throws UnauthenticatedMoxfieldError when the refresh carries no access token', async () => {
		const { fetcher } = scriptedFetcher(() => Response.json({}));
		const session = new MoxfieldSession(fetcher, { refreshToken: 'refresh', userId: USER_ID });

		expect(await rejection(() => session.refresh())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
