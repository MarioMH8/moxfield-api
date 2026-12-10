import { afterAll, beforeEach, describe, expect, it } from 'bun:test';

import { NotFoundMoxfieldError, RateLimitedMoxfieldError } from '../../error';
import type { DeckListType } from '../../schema';
import type { DeckExportFormat } from './deck-list.api';

// eslint-disable-next-line unicorn/no-unnecessary-global-this
const originalFetch = globalThis.fetch;
const EXPORT_ID = '0f7b6d9a-2c4e-4b1a-9f3d-8e5c7a1b2d4f';
const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';

const state = {
	deckExportId: EXPORT_ID,
	findByIdCalls: [] as string[],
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

const { default: DeckListApiClass } = await import('./deck-list.api');

const api = new DeckListApiClass();

function requestedUrl(index: number): string {
	const url = state.requestedUrls.at(index);
	if (url === undefined) {
		throw new TypeError(`expected a request URL at index ${String(index)}`);
	}

	return url;
}

function textResponse(body: string): Response {
	return new Response(body, {
		headers: { 'content-type': 'text/plain; charset=utf-8' },
		status: 200,
	});
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

describe('DeckListApi.export', () => {
	beforeEach(() => {
		state.requestedUrls.length = 0;
		state.findByIdCalls = [];
		state.deckExportId = EXPORT_ID;
		state.nextResponse = () => {
			throw new Error('unexpected request');
		};
		api.findById = (id: string) => {
			state.findByIdCalls.push(id);

			return Promise.resolve({ exportId: state.deckExportId } as unknown as DeckListType);
		};
	});

	afterAll(() => {
		// eslint-disable-next-line unicorn/no-global-object-property-assignment
		globalThis.fetch = originalFetch;
	});

	it('returns the raw text body verbatim', async () => {
		const body = '1 Aang, at the Crossroads (TLA) 1\n\nDeck\n1 Island\n\nSideboard\n';
		state.nextResponse = () => textResponse(body);

		const result = await api.export(PUBLIC_ID, 'plaintext');

		expect(result).toBe(body);
		expect(typeof result).toBe('string');
	});

	it('takes the exportId from the resolved deck and sends it with the format', async () => {
		state.nextResponse = () => textResponse('export body');

		await api.export(PUBLIC_ID, 'mtga');

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(state.requestedUrls).toHaveLength(1);
		const url = new URL(requestedUrl(0));
		expect(url.pathname).toBe(`/v2/decks/all/${PUBLIC_ID}/export`);
		expect(url.searchParams.get('exportId')).toBe(EXPORT_ID);
		expect(url.searchParams.get('format')).toBe('mtga');
	});

	it('extracts the public id from a deck URL', async () => {
		state.nextResponse = () => textResponse('export body');

		await api.export(`https://moxfield.com/decks/${PUBLIC_ID}`, 'full');

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(new URL(requestedUrl(0)).pathname).toBe(`/v2/decks/all/${PUBLIC_ID}/export`);
		expect(new URL(requestedUrl(0)).searchParams.get('format')).toBe('full');
	});

	it('extracts the public id from a www deck URL with a trailing slug', async () => {
		state.nextResponse = () => textResponse('export body');

		await api.export(`https://www.moxfield.com/decks/${PUBLIC_ID}/my-deck-name`, 'mtgo');

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(new URL(requestedUrl(0)).pathname).toBe(`/v2/decks/all/${PUBLIC_ID}/export`);
	});

	it('rejects an unsupported format before making any request', async () => {
		const error = await captureError(() => api.export(PUBLIC_ID, 'text' as unknown as DeckExportFormat));

		expect(error).toBeInstanceOf(Error);
		expect(state.requestedUrls).toHaveLength(0);
		expect(state.findByIdCalls).toHaveLength(0);
	});

	it('keeps NotFoundMoxfieldError on 404', async () => {
		state.nextResponse = () => new Response('not found', { status: 404 });

		const error = await captureError(() => api.export(PUBLIC_ID, 'plaintext'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(error instanceof NotFoundMoxfieldError ? error.status : undefined).toBe(404);
	});

	it('keeps RateLimitedMoxfieldError on 429', async () => {
		state.nextResponse = () => new Response('rate limited', { headers: { 'Retry-After': '0' }, status: 429 });

		const error = await captureError(() => api.export(PUBLIC_ID, 'plaintext'));

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(0);
	}, 10_000);
});
