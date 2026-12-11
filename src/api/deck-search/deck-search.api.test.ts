import { afterAll, beforeEach, describe, expect, it } from 'bun:test';

import StrictReader from '../../reader/strict.reader';

// eslint-disable-next-line unicorn/no-unnecessary-global-this
const originalFetch = globalThis.fetch;
const requestedUrls: string[] = [];

const emptySearchResponse = {
	data: [],
	pageNumber: 1,
	pageSize: 10,
	totalPages: 0,
	totalResults: 0,
};

// eslint-disable-next-line unicorn/no-global-object-property-assignment
globalThis.fetch = ((input: RequestInfo | URL) => {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
	requestedUrls.push(url);

	return Promise.resolve(Response.json(emptySearchResponse));
}) as typeof fetch;

const { default: DeckSearchApiClass } = await import('./deck-search.api');

const api = new DeckSearchApiClass(new StrictReader());

function requestedUrl(index: number): string {
	const url = requestedUrls.at(index);
	if (url === undefined) {
		throw new TypeError(`expected a request URL at index ${String(index)}`);
	}

	return url;
}

function lastSearchParameters(): URLSearchParams {
	return new URL(requestedUrl(-1)).searchParams;
}

describe('DeckSearchApi.search', () => {
	beforeEach(() => {
		requestedUrls.length = 0;
	});

	afterAll(() => {
		// eslint-disable-next-line unicorn/no-global-object-property-assignment
		globalThis.fetch = originalFetch;
	});

	it('maps q to deckName and does not send q', async () => {
		await api.search({ q: 'lathril' });

		const parameters = lastSearchParameters();
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
	});

	it('prefers an explicit deckName over q', async () => {
		await api.search({ deckName: 'lathril', q: 'ozai' });

		const parameters = lastSearchParameters();
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
	});

	it('does not send options that were not provided', async () => {
		await api.search({});

		expect(lastSearchParameters().size).toBe(0);
	});

	it('forwards filter and board', async () => {
		await api.search({ board: 'commanders', filter: 'card:Sol Ring' });

		const parameters = lastSearchParameters();
		expect(parameters.get('board')).toBe('commanders');
		expect(parameters.get('filter')).toBe('card:Sol Ring');
	});

	it('forwards signature spell card IDs', async () => {
		await api.search({
			commanderSignatureSpellCardId: 'commanderSpell',
			partnerSignatureSpellCardId: 'partnerSpell',
		});

		const parameters = lastSearchParameters();
		expect(parameters.get('commanderSignatureSpellCardId')).toBe('commanderSpell');
		expect(parameters.get('partnerSignatureSpellCardId')).toBe('partnerSpell');
	});

	it('serializes includePinned and showIllegal booleans, including false', async () => {
		await api.search({ includePinned: false, showIllegal: true });

		const parameters = lastSearchParameters();
		expect(parameters.get('includePinned')).toBe('false');
		expect(parameters.get('showIllegal')).toBe('true');
	});

	it('uses the search-sfw endpoint by default and search when sfw is false', async () => {
		await api.search({});
		expect(new URL(requestedUrl(0)).pathname).toBe('/v2/decks/search-sfw');

		await api.search({ sfw: false });
		expect(new URL(requestedUrl(1)).pathname).toBe('/v2/decks/search');
	});

	it('maps q to deckName on searchTop as well', async () => {
		await api.searchTop({ limit: 5, q: 'lathril' });

		const parameters = new URL(requestedUrl(0)).searchParams;
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
	});
});
