import { describe, expect, it } from 'bun:test';

import { MoxfieldError, NotFoundMoxfieldError, RateLimitedMoxfieldError } from '../error';
import type { FetcherType } from './fetcher.type';
import createMoxfieldFetcher, { createMoxfieldTextFetcher, MOXFIELD_USER_AGENT } from './moxfield.fetcher';

function jsonOkResponse(body: unknown): Response {
	return Response.json(body, {
		headers: { 'content-type': 'application/json' },
		status: 200,
	});
}

function htmlForbiddenResponse(): Response {
	return new Response('<!DOCTYPE html><html><body>cloudflare</body></html>', {
		headers: { 'content-type': 'text/html; charset=UTF-8' },
		status: 403,
		statusText: 'Forbidden',
	});
}

function fetcherReturning(response: Response): FetcherType {
	return (() => Promise.resolve(response)) as unknown as FetcherType;
}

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

describe('createMoxfieldFetcher', () => {
	it('throws a MoxfieldError with the status when Cloudflare answers with HTML', async () => {
		const fetcher = createMoxfieldFetcher(fetcherReturning(htmlForbiddenResponse()));

		const error = await captureError(() =>
			fetcher('https://api2.moxfield.com/v3/decks/all/abc', { method: 'GET' })
		);
		const moxfieldError = expectMoxfieldError(error);

		expect(error).not.toBeInstanceOf(SyntaxError);
		expect(moxfieldError.status).toBe(403);
		expect(moxfieldError.message).toContain('403 Forbidden');
		expect(moxfieldError.message).toContain('text/html');
		expect(moxfieldError.message).toContain('cloudflare');
	});

	it('returns the parsed object for a JSON response', async () => {
		const fetcher = createMoxfieldFetcher(fetcherReturning(jsonOkResponse({ cards: [{ id: '1q5Av' }] })));

		const result: unknown = await fetcher('https://api2.moxfield.com/v3/cards/named?q=ozai');

		expect(result).toEqual({ cards: [{ id: '1q5Av' }] });
	});

	it('throws a MoxfieldError when a successful response is not JSON', async () => {
		const fetcher = createMoxfieldFetcher(
			fetcherReturning(
				new Response('<html>challenge</html>', {
					headers: { 'content-type': 'text/html' },
					status: 200,
				})
			)
		);

		const error = await captureError(() => fetcher('https://api2.moxfield.com/v3/cards/named?q=ozai'));
		const moxfieldError = expectMoxfieldError(error);

		expect(moxfieldError.status).toBe(200);
		expect(moxfieldError.message).toContain('challenge');
	});

	it('includes the API error message from a JSON error body', async () => {
		const fetcher = createMoxfieldFetcher(
			fetcherReturning(
				Response.json(
					{ error: 'boom', status: 500 },
					{
						headers: { 'content-type': 'application/json' },
						status: 500,
						statusText: 'Internal Server Error',
					}
				)
			)
		);

		const error = await captureError(() => fetcher('https://api2.moxfield.com/v3/cards/named?q=ozai'));
		const moxfieldError = expectMoxfieldError(error);

		expect(moxfieldError.status).toBe(500);
		expect(moxfieldError.message).toContain('boom');
	});

	it('keeps throwing NotFoundMoxfieldError on 404', async () => {
		const fetcher = createMoxfieldFetcher(fetcherReturning(new Response('not found', { status: 404 })));

		const error = await captureError(() => fetcher('https://api2.moxfield.com/v3/decks/all/missing'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(expectMoxfieldError(error).status).toBe(404);
	});

	it('keeps throwing RateLimitedMoxfieldError with Retry-After on 429', async () => {
		const fetcher = createMoxfieldFetcher(
			fetcherReturning(new Response('rate limited', { headers: { 'Retry-After': '0' }, status: 429 }))
		);

		const error = await captureError(() => fetcher('https://api2.moxfield.com/v3/decks/all/abc'));

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(0);
		expect(expectMoxfieldError(error).status).toBe(429);
	}, 10_000);

	it('sends a browser User-Agent and preserves the request options', async () => {
		let receivedInit: RequestInit | undefined;
		const fetcher = ((_input: Parameters<FetcherType>[0], init?: Parameters<FetcherType>[1]): Promise<Response> => {
			receivedInit = init;

			return Promise.resolve(jsonOkResponse({ ok: true }));
		}) as unknown as FetcherType;

		await createMoxfieldFetcher(fetcher)('https://api2.moxfield.com/v3/cards/named?q=ozai', { method: 'GET' });

		const headers = new Headers(receivedInit?.headers);

		expect(receivedInit?.method).toBe('GET');
		expect(headers.get('User-Agent')).toBe(MOXFIELD_USER_AGENT);
		expect(MOXFIELD_USER_AGENT).toContain('Mozilla/5.0 (Macintosh');
		expect(MOXFIELD_USER_AGENT).toContain('Chrome');
	});

	it('does not overwrite a caller-supplied User-Agent', async () => {
		let receivedInit: RequestInit | undefined;
		const fetcher = ((_input: Parameters<FetcherType>[0], init?: Parameters<FetcherType>[1]): Promise<Response> => {
			receivedInit = init;

			return Promise.resolve(jsonOkResponse({ ok: true }));
		}) as unknown as FetcherType;

		await createMoxfieldFetcher(fetcher)('https://api2.moxfield.com/v3/cards/named?q=ozai', {
			headers: { 'User-Agent': 'custom-agent' },
		});

		expect(new Headers(receivedInit?.headers).get('User-Agent')).toBe('custom-agent');
	});
});

describe('createMoxfieldTextFetcher', () => {
	function textResponse(body: string, contentType = 'text/plain; charset=utf-8'): Response {
		return new Response(body, {
			headers: { 'content-type': contentType },
			status: 200,
		});
	}

	it('returns the text body verbatim without parsing it as JSON', async () => {
		const body = '1 Aang, at the Crossroads (TLA) 1\n\nDeck\n1 Island\n';
		const fetcher = createMoxfieldTextFetcher(fetcherReturning(textResponse(body)));

		const result = await fetcher('https://api2.moxfield.com/v2/decks/all/abc/export?format=plaintext');

		expect(result).toBe(body);
		expect(typeof result).toBe('string');
	});

	it('does not parse a JSON-looking body', async () => {
		const body = '{"cards":[]}';
		const fetcher = createMoxfieldTextFetcher(fetcherReturning(textResponse(body)));

		expect(await fetcher('https://api2.moxfield.com/v2/decks/all/abc/export?format=full')).toBe(body);
	});

	it('sends the browser User-Agent and preserves the request options', async () => {
		let receivedInit: RequestInit | undefined;
		const fetcher = ((_input: Parameters<FetcherType>[0], init?: Parameters<FetcherType>[1]): Promise<Response> => {
			receivedInit = init;

			return Promise.resolve(textResponse('ok'));
		}) as unknown as FetcherType;

		await createMoxfieldTextFetcher(fetcher)('https://api2.moxfield.com/v2/decks/all/abc/export', {
			method: 'GET',
		});

		expect(receivedInit?.method).toBe('GET');
		expect(new Headers(receivedInit?.headers).get('User-Agent')).toBe(MOXFIELD_USER_AGENT);
	});

	it('keeps throwing NotFoundMoxfieldError on 404', async () => {
		const fetcher = createMoxfieldTextFetcher(fetcherReturning(new Response('not found', { status: 404 })));

		const error = await captureError(() => fetcher('https://api2.moxfield.com/v2/decks/all/missing/export'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(expectMoxfieldError(error).status).toBe(404);
	});

	it('maps a 400 response to a MoxfieldError with the API message', async () => {
		const fetcher = createMoxfieldTextFetcher(
			fetcherReturning(
				Response.json(
					{ format: ['The value text is not valid for Format.'] },
					{ headers: { 'content-type': 'application/json' }, status: 400, statusText: 'Bad Request' }
				)
			)
		);

		const error = await captureError(() =>
			fetcher('https://api2.moxfield.com/v2/decks/all/abc/export?format=text')
		);
		const moxfieldError = expectMoxfieldError(error);

		expect(moxfieldError.status).toBe(400);
		expect(moxfieldError.message).toContain('not valid for Format');
	});

	it('keeps throwing RateLimitedMoxfieldError with Retry-After on 429', async () => {
		const fetcher = createMoxfieldTextFetcher(
			fetcherReturning(new Response('rate limited', { headers: { 'Retry-After': '0' }, status: 429 }))
		);

		const error = await captureError(() => fetcher('https://api2.moxfield.com/v2/decks/all/abc/export'));

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(0);
		expect(expectMoxfieldError(error).status).toBe(429);
	}, 10_000);
});
