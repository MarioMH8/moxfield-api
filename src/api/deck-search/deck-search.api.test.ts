import { afterAll, afterEach, describe, expect, it } from 'bun:test';
import type { JsonBodyType } from 'msw';
import { http, HttpResponse } from 'msw';

import { MOXFIELD_USER_AGENT } from '../../fetcher/moxfield.fetcher';
import type { DeckSearchType } from '../../schema';
import { disableTestNetwork, enableTestNetwork } from '../../test-utils/network';

const BASE = 'https://api2.moxfield.com';
const SEARCH_URL = `${BASE}/v2/decks/search-sfw`;
const SEARCH_ANY_URL = `${BASE}/v2/decks/search`;

const network = await enableTestNetwork();
const seen: Request[] = [];

/*
 * The network must be enabled before the module evaluates: the API module
 * builds its fetcher at module scope, so a static import would capture the
 * native fetch.
 */
const { default: DeckSearchApiClass } = await import('./deck-search.api');

const api = new DeckSearchApiClass();

afterEach(() => {
	network.resetHandlers();
	seen.length = 0;
});

afterAll(async () => {
	await disableTestNetwork(network);
});

const emptySearchResponse = {
	data: [],
	pageNumber: 1,
	pageSize: 10,
	totalPages: 0,
	totalResults: 0,
};

const author = {
	badges: [],
	displayName: 'Mario Menéndez',
	userName: 'MarioMH8',
};

function record(request: Request): void {
	seen.push(request);
}

function requestedUrl(index: number): URL {
	const request = seen.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
}

function lastSearchParameters(): URLSearchParams {
	const request = seen.at(-1);
	if (request === undefined) {
		throw new TypeError('expected a recorded request');
	}

	return new URL(request.url).searchParams;
}

function jsonResponse(body: JsonBodyType): Response {
	return HttpResponse.json(body);
}

function searchItem(id: string, name: string) {
	return {
		areCommentsEnabled: true,
		authors: [author],
		authorsCanEdit: false,
		bookmarkCount: 12,
		colorIdentity: ['U'],
		colorIdentityPercentages: { black: 0, blue: 100, green: 0, red: 0, white: 0 },
		colorPercentages: { black: 0, blue: 100, green: 0, red: 0, white: 0 },
		colors: ['U'],
		commanders: [],
		commentCount: 0,
		createdAtUtc: '2026-11-01T12:00:00.000Z',
		createdByUser: author,
		format: 'commander',
		hasPrimer: false,
		hubNames: [],
		id,
		ignoreBrackets: false,
		isLegal: true,
		isShared: false,
		lastUpdatedAtUtc: '2026-12-09T08:30:00.000Z',
		likeCount: 3,
		mainboardCount: 99,
		mainCardIdIsBackFace: false,
		mainCardIdIsCardFace: true,
		maybeboardCount: 0,
		name,
		publicId: id,
		publicUrl: `https://moxfield.com/decks/${id}`,
		sfwCommentCount: 0,
		sideboardCount: 0,
		signatureSpells: [],
		viewCount: 240,
		visibility: 'public',
	};
}

function serveSearch(resolve: (pageNumber: number) => JsonBodyType = () => emptySearchResponse): void {
	const resolver = ({ request }: { request: Request }): Response => {
		record(request);
		const url = new URL(request.url);
		const pageNumber = Number(url.searchParams.get('pageNumber') ?? '1');

		return jsonResponse(resolve(pageNumber));
	};

	network.use(http.get(SEARCH_URL, resolver), http.get(SEARCH_ANY_URL, resolver));
}

describe('DeckSearchApi.search', () => {
	it('maps q to deckName and does not send q', async () => {
		serveSearch();

		await api.search({ q: 'lathril' });

		const parameters = lastSearchParameters();
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
		expect(requestedUrl(0).pathname).toBe('/v2/decks/search-sfw');
	});

	it('prefers an explicit deckName over q', async () => {
		serveSearch();

		await api.search({ deckName: 'lathril', q: 'ozai' });

		const parameters = lastSearchParameters();
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
	});

	it('does not send options that were not provided', async () => {
		serveSearch();

		await api.search({});

		expect(lastSearchParameters().size).toBe(0);
	});

	it('forwards filter and board', async () => {
		serveSearch();

		await api.search({ board: 'commanders', filter: 'card:Sol Ring' });

		const parameters = lastSearchParameters();
		expect(parameters.get('board')).toBe('commanders');
		expect(parameters.get('filter')).toBe('card:Sol Ring');
	});

	it('forwards signature spell card IDs', async () => {
		serveSearch();

		await api.search({
			commanderSignatureSpellCardId: 'commanderSpell',
			partnerSignatureSpellCardId: 'partnerSpell',
		});

		const parameters = lastSearchParameters();
		expect(parameters.get('commanderSignatureSpellCardId')).toBe('commanderSpell');
		expect(parameters.get('partnerSignatureSpellCardId')).toBe('partnerSpell');
	});

	it('serializes includePinned and showIllegal booleans, including false', async () => {
		serveSearch();

		await api.search({ includePinned: false, showIllegal: true });

		const parameters = lastSearchParameters();
		expect(parameters.get('includePinned')).toBe('false');
		expect(parameters.get('showIllegal')).toBe('true');
	});

	it('forwards the newer bracket, format and author options', async () => {
		serveSearch();

		await api.search({
			authorUserNames: ['MarioMH8', 'Au57inC'],
			fmt: 'commander',
			maxBracket: 4,
			minBracket: 2,
			sort: 'mostLiked',
		});

		const parameters = lastSearchParameters();
		expect(parameters.get('authorUserNames')).toBe('MarioMH8,Au57inC');
		expect(parameters.get('fmt')).toBe('commander');
		expect(parameters.get('maxBracket')).toBe('4');
		expect(parameters.get('minBracket')).toBe('2');
		expect(parameters.get('sortDirection')).toBe('descending');
		expect(parameters.get('sortType')).toBe('likes');
		expect(parameters.has('sort')).toBe(false);
	});

	it('uses the search-sfw endpoint by default and search when sfw is false', async () => {
		serveSearch();

		await api.search({});
		expect(requestedUrl(0).pathname).toBe('/v2/decks/search-sfw');

		await api.search({ sfw: false });
		expect(requestedUrl(1).pathname).toBe('/v2/decks/search');
	});

	it('sends a GET with the browser User-Agent', async () => {
		serveSearch();

		await api.search({});

		const request = seen.at(0);
		if (request === undefined) {
			throw new TypeError('expected a recorded request');
		}

		expect(request.method).toBe('GET');
		expect(request.headers.get('user-agent')).toBe(MOXFIELD_USER_AGENT);
	});

	it('maps q to deckName on searchTop as well', async () => {
		serveSearch();

		await api.searchTop({ limit: 5, q: 'lathril' });

		const parameters = new URL(requestedUrl(0)).searchParams;
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
	});

	it('paginates searchTop across pages and truncates to the limit', async () => {
		serveSearch(pageNumber =>
			pageNumber === 1
				? {
						data: [searchItem('deck-a', 'Deck A'), searchItem('deck-b', 'Deck B')],
						pageNumber,
						pageSize: 2,
						totalPages: 2,
						totalResults: 3,
					}
				: {
						data: [searchItem('deck-c', 'Deck C')],
						pageNumber,
						pageSize: 2,
						totalPages: 2,
						totalResults: 3,
					}
		);

		const result: DeckSearchType = await api.searchTop({ limit: 3, pageSize: 2 });

		expect(seen).toHaveLength(2);
		expect(requestedUrl(0).searchParams.get('pageNumber')).toBe('1');
		expect(requestedUrl(0).searchParams.get('pageSize')).toBe('2');
		expect(requestedUrl(1).searchParams.get('pageNumber')).toBe('2');
		expect(requestedUrl(1).searchParams.get('pageSize')).toBe('2');
		expect(result.data.map(deck => deck.name)).toEqual(['Deck A', 'Deck B', 'Deck C']);
	});
});
