import network from '@test/setup';
import { BASE, lastRequest, REFRESH_URL, USER_ID } from '@test/support';
import { describe, expect, it } from 'bun:test';
import type { JsonBodyType } from 'msw';
import { http, HttpResponse } from 'msw';

import MoxfieldSession from '../auth/session';
import {
	CloudflareBlockedError,
	MoxfieldError,
	NotFoundMoxfieldError,
	RateLimitedMoxfieldError,
	UnauthenticatedMoxfieldError,
} from '../error';
import MoxfieldFetcher, { MOXFIELD_USER_AGENT } from './moxfield.fetcher';

const DECK_URL = `${BASE}/v3/decks/all/abc`;
const EXPORT_URL = `${BASE}/v2/decks/all/abc/export`;

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the fetcher to throw');
}

function expectMoxfieldError(error: unknown): MoxfieldError {
	expect(error).toBeInstanceOf(MoxfieldError);
	if (!(error instanceof MoxfieldError)) {
		throw new Error(`expected a MoxfieldError, received ${String(error)}`);
	}

	return error;
}

function htmlResponse(body: string, status = 200, statusText?: string): Response {
	return new HttpResponse(body, {
		headers: { 'content-type': 'text/html; charset=UTF-8' },
		status,
		...(statusText !== undefined && { statusText }),
	});
}

function textResponse(body: string): Response {
	return new HttpResponse(body, {
		headers: { 'content-type': 'text/plain; charset=utf-8' },
		status: 200,
	});
}

function jsonResponse(body: JsonBodyType, init?: ResponseInit): Response {
	return HttpResponse.json(body, init);
}

describe('createMoxfieldFetcher', () => {
	it('throws a MoxfieldError with the status when Cloudflare answers with HTML', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(
			http.get(DECK_URL, () =>
				htmlResponse(
					'<!DOCTYPE html><html><head><title>Attention Required! | Cloudflare</title><body>Sorry, you have been blocked</body></html>',
					403,
					'Forbidden'
				)
			)
		);

		const error = await captureError(() => fetcher(DECK_URL, { method: 'GET' }));
		const moxfieldError = expectMoxfieldError(error);

		expect(error).not.toBeInstanceOf(SyntaxError);
		expect(error).toBeInstanceOf(CloudflareBlockedError);
		expect(moxfieldError.status).toBe(403);
		expect(moxfieldError.message).toContain('403');
		expect(moxfieldError.message).toContain('text/html');
		expect(moxfieldError.message).toContain('Cloudflare');
		expect(moxfieldError.message).toContain('MOXFIELD_PROXY_URL');
	});

	it('does not treat a JSON 403 as a Cloudflare HTML block', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(
			http.get(DECK_URL, () =>
				HttpResponse.json({ error: 'forbidden' }, { status: 403, statusText: 'Forbidden' })
			)
		);

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(MoxfieldError);
		expect(error).not.toBeInstanceOf(CloudflareBlockedError);
	});

	it('returns the parsed object for a JSON response', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(http.get(DECK_URL, () => jsonResponse({ cards: [{ id: '1q5Av' }] })));

		const result: unknown = await fetcher(DECK_URL);

		expect(result).toEqual({ cards: [{ id: '1q5Av' }] });
	});

	it('throws a MoxfieldError when a successful response is not JSON', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(http.get(DECK_URL, () => htmlResponse('<html>challenge</html>')));

		const error = await captureError(() => fetcher(DECK_URL));
		const moxfieldError = expectMoxfieldError(error);

		expect(moxfieldError.status).toBe(200);
		expect(moxfieldError.message).toContain('challenge');
	});

	it('includes the API error message from a JSON error body', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(
			http.get(DECK_URL, () =>
				jsonResponse({ error: 'boom', status: 500 }, { status: 500, statusText: 'Internal Server Error' })
			)
		);

		const error = await captureError(() => fetcher(DECK_URL));
		const moxfieldError = expectMoxfieldError(error);

		expect(moxfieldError.status).toBe(500);
		expect(moxfieldError.message).toContain('boom');
	});

	it('keeps throwing NotFoundMoxfieldError on 404', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(http.get(DECK_URL, () => new HttpResponse('not found', { status: 404 })));

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(expectMoxfieldError(error).status).toBe(404);
	});

	it('keeps throwing RateLimitedMoxfieldError with Retry-After on 429', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(
			http.get(DECK_URL, () => new HttpResponse('rate limited', { headers: { 'Retry-After': '0' }, status: 429 }))
		);

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(0);
		expect(expectMoxfieldError(error).status).toBe(429);
	}, 10_000);

	it('sends a browser User-Agent and preserves the request options', async () => {
		const fetcher = MoxfieldFetcher.json();

		await fetcher(DECK_URL, { method: 'GET' });

		const request = lastRequest();

		expect(request.method).toBe('GET');
		expect(request.headers.get('user-agent')).toBe(MOXFIELD_USER_AGENT);
		expect(MOXFIELD_USER_AGENT).toContain('Mozilla/5.0 (Macintosh');
		expect(MOXFIELD_USER_AGENT).toContain('Chrome');
	});

	it('sends the default browser headers and allows overriding them', async () => {
		const fetcher = MoxfieldFetcher.json(fetch, {
			headers: { 'Accept-Language': 'es-ES', 'x-moxfield-version': '2026.12.20.1' },
		});

		await fetcher(DECK_URL);

		const request = lastRequest();
		expect(request.headers.get('accept')).toBe('application/json, text/plain, */*');
		expect(request.headers.get('accept-language')).toBe('es-ES');
		expect(request.headers.get('origin')).toBe('https://moxfield.com');
		expect(request.headers.get('referer')).toBe('https://moxfield.com/');
		expect(request.headers.get('sec-fetch-site')).toBe('same-site');
		expect(request.headers.get('x-moxfield-version')).toBe('2026.12.20.1');
	});

	it('does not overwrite a caller-supplied User-Agent', async () => {
		const fetcher = MoxfieldFetcher.json();

		await fetcher(DECK_URL, { headers: { 'User-Agent': 'custom-agent' } });

		expect(lastRequest().headers.get('user-agent')).toBe('custom-agent');
	});
});

describe('createMoxfieldTextFetcher', () => {
	it('returns the text body verbatim without parsing it as JSON', async () => {
		const textFetcher = MoxfieldFetcher.text();
		const body = '1 Aang, at the Crossroads (TLA) 1\n\nDeck\n1 Island\n';
		network.use(http.get(EXPORT_URL, () => textResponse(body)));

		const result = await textFetcher(EXPORT_URL);

		expect(result).toBe(body);
		expect(typeof result).toBe('string');
	});

	it('does not parse a JSON-looking body', async () => {
		const textFetcher = MoxfieldFetcher.text();
		const body = '{"cards":[]}';
		network.use(http.get(EXPORT_URL, () => textResponse(body)));

		expect(await textFetcher(EXPORT_URL)).toBe(body);
	});

	it('sends the browser User-Agent and preserves the request options', async () => {
		const textFetcher = MoxfieldFetcher.text();

		await textFetcher(EXPORT_URL, { method: 'GET' });

		const request = lastRequest();

		expect(request.method).toBe('GET');
		expect(request.headers.get('user-agent')).toBe(MOXFIELD_USER_AGENT);
	});

	it('keeps throwing NotFoundMoxfieldError on 404', async () => {
		const textFetcher = MoxfieldFetcher.text();
		network.use(http.get(EXPORT_URL, () => new HttpResponse('not found', { status: 404 })));

		const error = await captureError(() => textFetcher(EXPORT_URL));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(expectMoxfieldError(error).status).toBe(404);
	});

	it('validates the expected host and text content type when requested', async () => {
		const textFetcher = MoxfieldFetcher.text();

		const hostError = await captureError(() => textFetcher(EXPORT_URL, undefined, { host: 'api.moxfield.com' }));
		expect(expectMoxfieldError(hostError).message).toContain('Expected host api.moxfield.com');

		network.use(http.get(EXPORT_URL, () => textResponse('deck')));
		expect(
			await textFetcher(EXPORT_URL, undefined, {
				contentTypes: ['text/plain'],
				host: new URL(EXPORT_URL).hostname,
			})
		).toBe('deck');

		network.use(http.get(EXPORT_URL, () => htmlResponse('<html></html>')));
		const typeError = await captureError(() =>
			textFetcher(EXPORT_URL, undefined, { contentTypes: ['text/plain'] })
		);
		expect(expectMoxfieldError(typeError).message).toContain('unexpected content-type');
	});

	it('maps a 400 response to a MoxfieldError with the API message', async () => {
		const textFetcher = MoxfieldFetcher.text();
		network.use(
			http.get(EXPORT_URL, () =>
				jsonResponse(
					{ format: ['The value text is not valid for Format.'] },
					{ status: 400, statusText: 'Bad Request' }
				)
			)
		);

		const error = await captureError(() => textFetcher(EXPORT_URL));
		const moxfieldError = expectMoxfieldError(error);

		expect(moxfieldError.status).toBe(400);
		expect(moxfieldError.message).toContain('not valid for Format');
	});

	it('keeps throwing RateLimitedMoxfieldError with Retry-After on 429', async () => {
		const textFetcher = MoxfieldFetcher.text();
		network.use(
			http.get(
				EXPORT_URL,
				() => new HttpResponse('rate limited', { headers: { 'Retry-After': '0' }, status: 429 })
			)
		);

		const error = await captureError(() => textFetcher(EXPORT_URL));

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(0);
		expect(expectMoxfieldError(error).status).toBe(429);
	}, 10_000);
});

describe('session authentication', () => {
	function session(accessToken = 'old-token'): MoxfieldSession {
		return new MoxfieldSession(fetch, { accessToken, refreshToken: 'refresh', userId: USER_ID });
	}

	function renewedToken(): Response {
		return jsonResponse({
			access_token: 'renewed-token',
			expiration: new Date(Date.now() + 900_000).toISOString(),
		});
	}

	it('throws UnauthenticatedMoxfieldError on 401 without a session', async () => {
		const fetcher = MoxfieldFetcher.json();
		network.use(http.get(DECK_URL, () => new HttpResponse('no session', { status: 401 })));

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(expectMoxfieldError(error).status).toBe(401);
	});

	it('renews the session once and retries the request after a 401', async () => {
		const authorizations: (null | string)[] = [];
		let attempts = 0;
		const fetcher = MoxfieldFetcher.json(fetch, { authenticator: session() });
		network.use(
			http.get(DECK_URL, ({ request }) => {
				authorizations.push(request.headers.get('authorization'));
				attempts += 1;

				return attempts === 1 ? new HttpResponse(undefined, { status: 401 }) : jsonResponse({ cards: [] });
			}),
			http.post(REFRESH_URL, () => renewedToken())
		);

		await fetcher(DECK_URL);

		expect(authorizations).toEqual(['Bearer old-token', 'Bearer renewed-token']);
	});

	it('does not retry when the session cannot refresh', async () => {
		let requests = 0;
		const fetcher = MoxfieldFetcher.json(fetch, {
			authenticator: new MoxfieldSession(fetch, { accessToken: 'token', userId: USER_ID }),
		});
		network.use(
			http.get(DECK_URL, () => {
				requests += 1;

				return new HttpResponse(undefined, { status: 401 });
			})
		);

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toBe(1);
	});

	it('does not retry a second 401 after renewing', async () => {
		const refreshCalls: string[] = [];
		const fetcher = MoxfieldFetcher.json(fetch, { authenticator: session() });
		network.use(
			http.get(DECK_URL, () => new HttpResponse('still no session', { status: 401 })),
			http.post(REFRESH_URL, () => {
				refreshCalls.push('refresh');

				return renewedToken();
			})
		);

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(refreshCalls).toHaveLength(1);
	});

	it('leaves a caller-supplied Authorization header alone', async () => {
		const authorizations: (null | string)[] = [];
		let refreshCalls = 0;
		const fetcher = MoxfieldFetcher.json(fetch, { authenticator: session() });
		network.use(
			http.get(DECK_URL, ({ request }) => {
				authorizations.push(request.headers.get('authorization'));

				return new HttpResponse(undefined, { status: 401 });
			}),
			http.post(REFRESH_URL, () => {
				refreshCalls += 1;

				return renewedToken();
			})
		);

		const error = await captureError(() => fetcher(DECK_URL, { headers: { Authorization: 'Bearer caller' } }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(authorizations).toEqual(['Bearer caller']);
		expect(refreshCalls).toBe(0);
	});

	it('shares one refresh between two concurrent 401s', async () => {
		let refreshCalls = 0;
		let attempts = 0;
		const fetcher = MoxfieldFetcher.json(fetch, { authenticator: session() });
		network.use(
			http.get(DECK_URL, () => {
				attempts += 1;

				return attempts <= 2 ? new HttpResponse(undefined, { status: 401 }) : jsonResponse({ cards: [] });
			}),
			http.post(REFRESH_URL, () => {
				refreshCalls += 1;

				return renewedToken();
			})
		);

		await Promise.all([fetcher(DECK_URL), fetcher(DECK_URL)]);

		expect(refreshCalls).toBe(1);
	});

	it('does not resend when the refresh returns the same bearer token', async () => {
		let requests = 0;
		const fetcher = MoxfieldFetcher.json(fetch, { authenticator: session() });
		network.use(
			http.get(DECK_URL, () => {
				requests += 1;

				return new HttpResponse(undefined, { status: 401 });
			}),
			http.post(REFRESH_URL, () =>
				jsonResponse({ access_token: 'old-token', expiration: new Date(Date.now() + 900_000).toISOString() })
			)
		);

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toBe(1);
	});

	it('sends the session headers on a text endpoint', async () => {
		const authorizations: (null | string)[] = [];
		const textFetcher = MoxfieldFetcher.text(fetch, session());
		network.use(
			http.get(EXPORT_URL, ({ request }) => {
				authorizations.push(request.headers.get('authorization'));

				return textResponse('deck');
			})
		);

		expect(await textFetcher(EXPORT_URL)).toBe('deck');
		expect(authorizations).toEqual(['Bearer old-token']);
	});

	it('renews and retries a text endpoint after a 401', async () => {
		const authorizations: (null | string)[] = [];
		let attempts = 0;
		const textFetcher = MoxfieldFetcher.text(fetch, session());
		network.use(
			http.get(EXPORT_URL, ({ request }) => {
				authorizations.push(request.headers.get('authorization'));
				attempts += 1;

				return attempts === 1 ? new HttpResponse(undefined, { status: 401 }) : textResponse('deck');
			}),
			http.post(REFRESH_URL, () => renewedToken())
		);

		expect(await textFetcher(EXPORT_URL)).toBe('deck');
		expect(authorizations).toEqual(['Bearer old-token', 'Bearer renewed-token']);
	});

	it('does not reach the session for a 404', async () => {
		const fetcher = MoxfieldFetcher.json(fetch, { authenticator: session() });
		network.use(http.get(DECK_URL, () => new HttpResponse('not found', { status: 404 })));

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
	});
});
