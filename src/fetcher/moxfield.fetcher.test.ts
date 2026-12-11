import { afterAll, afterEach, describe, expect, it } from 'bun:test';
import type { JsonBodyType } from 'msw';
import { http, HttpResponse } from 'msw';

import { MoxfieldError, NotFoundMoxfieldError, RateLimitedMoxfieldError } from '../error';
import { disableTestNetwork, enableTestNetwork } from '../test-utils/network';
import createMoxfieldFetcher, { createMoxfieldTextFetcher, MOXFIELD_USER_AGENT } from './moxfield.fetcher';

const BASE = 'https://api2.moxfield.com';
const DECK_URL = `${BASE}/v3/decks/all/abc`;
const EXPORT_URL = `${BASE}/v2/decks/all/abc/export`;

const network = await enableTestNetwork();
const seen: Request[] = [];

function record(request: Request): void {
	seen.push(request);
}

function lastRequest(): Request {
	const request = seen.at(-1);
	if (request === undefined) {
		throw new TypeError('expected a recorded request');
	}

	return request;
}

afterEach(() => {
	network.resetHandlers();
	seen.length = 0;
});
afterAll(async () => {
	await disableTestNetwork(network);
});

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
		const fetcher = createMoxfieldFetcher();
		network.use(
			http.get(DECK_URL, ({ request }) => {
				record(request);

				return htmlResponse('<!DOCTYPE html><html><body>cloudflare</body></html>', 403, 'Forbidden');
			})
		);

		const error = await captureError(() => fetcher(DECK_URL, { method: 'GET' }));
		const moxfieldError = expectMoxfieldError(error);

		expect(error).not.toBeInstanceOf(SyntaxError);
		expect(moxfieldError.status).toBe(403);
		expect(moxfieldError.message).toContain('403 Forbidden');
		expect(moxfieldError.message).toContain('text/html');
		expect(moxfieldError.message).toContain('cloudflare');
	});

	it('returns the parsed object for a JSON response', async () => {
		const fetcher = createMoxfieldFetcher();
		network.use(http.get(DECK_URL, () => jsonResponse({ cards: [{ id: '1q5Av' }] })));

		const result: unknown = await fetcher(DECK_URL);

		expect(result).toEqual({ cards: [{ id: '1q5Av' }] });
	});

	it('throws a MoxfieldError when a successful response is not JSON', async () => {
		const fetcher = createMoxfieldFetcher();
		network.use(http.get(DECK_URL, () => htmlResponse('<html>challenge</html>')));

		const error = await captureError(() => fetcher(DECK_URL));
		const moxfieldError = expectMoxfieldError(error);

		expect(moxfieldError.status).toBe(200);
		expect(moxfieldError.message).toContain('challenge');
	});

	it('includes the API error message from a JSON error body', async () => {
		const fetcher = createMoxfieldFetcher();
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
		const fetcher = createMoxfieldFetcher();
		network.use(http.get(DECK_URL, () => new HttpResponse('not found', { status: 404 })));

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(expectMoxfieldError(error).status).toBe(404);
	});

	it('keeps throwing RateLimitedMoxfieldError with Retry-After on 429', async () => {
		const fetcher = createMoxfieldFetcher();
		network.use(
			http.get(DECK_URL, () => new HttpResponse('rate limited', { headers: { 'Retry-After': '0' }, status: 429 }))
		);

		const error = await captureError(() => fetcher(DECK_URL));

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(0);
		expect(expectMoxfieldError(error).status).toBe(429);
	}, 10_000);

	it('sends a browser User-Agent and preserves the request options', async () => {
		const fetcher = createMoxfieldFetcher();
		network.use(
			http.get(DECK_URL, ({ request }) => {
				record(request);

				return jsonResponse({ ok: true });
			})
		);

		await fetcher(DECK_URL, { method: 'GET' });

		const request = lastRequest();

		expect(request.method).toBe('GET');
		expect(request.headers.get('user-agent')).toBe(MOXFIELD_USER_AGENT);
		expect(MOXFIELD_USER_AGENT).toContain('Mozilla/5.0 (Macintosh');
		expect(MOXFIELD_USER_AGENT).toContain('Chrome');
	});

	it('does not overwrite a caller-supplied User-Agent', async () => {
		const fetcher = createMoxfieldFetcher();
		network.use(
			http.get(DECK_URL, ({ request }) => {
				record(request);

				return jsonResponse({ ok: true });
			})
		);

		await fetcher(DECK_URL, { headers: { 'User-Agent': 'custom-agent' } });

		expect(lastRequest().headers.get('user-agent')).toBe('custom-agent');
	});
});

describe('createMoxfieldTextFetcher', () => {
	it('returns the text body verbatim without parsing it as JSON', async () => {
		const textFetcher = createMoxfieldTextFetcher();
		const body = '1 Aang, at the Crossroads (TLA) 1\n\nDeck\n1 Island\n';
		network.use(http.get(EXPORT_URL, () => textResponse(body)));

		const result = await textFetcher(EXPORT_URL);

		expect(result).toBe(body);
		expect(typeof result).toBe('string');
	});

	it('does not parse a JSON-looking body', async () => {
		const textFetcher = createMoxfieldTextFetcher();
		const body = '{"cards":[]}';
		network.use(http.get(EXPORT_URL, () => textResponse(body)));

		expect(await textFetcher(EXPORT_URL)).toBe(body);
	});

	it('sends the browser User-Agent and preserves the request options', async () => {
		const textFetcher = createMoxfieldTextFetcher();
		network.use(
			http.get(EXPORT_URL, ({ request }) => {
				record(request);

				return textResponse('ok');
			})
		);

		await textFetcher(EXPORT_URL, { method: 'GET' });

		const request = lastRequest();

		expect(request.method).toBe('GET');
		expect(request.headers.get('user-agent')).toBe(MOXFIELD_USER_AGENT);
	});

	it('keeps throwing NotFoundMoxfieldError on 404', async () => {
		const textFetcher = createMoxfieldTextFetcher();
		network.use(http.get(EXPORT_URL, () => new HttpResponse('not found', { status: 404 })));

		const error = await captureError(() => textFetcher(EXPORT_URL));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(expectMoxfieldError(error).status).toBe(404);
	});

	it('maps a 400 response to a MoxfieldError with the API message', async () => {
		const textFetcher = createMoxfieldTextFetcher();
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
		const textFetcher = createMoxfieldTextFetcher();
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
