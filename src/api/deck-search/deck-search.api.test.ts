import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { deckSearchPage1, deckSearchPage2, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import { MOXFIELD_USER_AGENT } from '../../fetcher/moxfield.fetcher';
import JsonReader from '../../reader/json.reader';
import type { DeckSearchType } from '../../schema';
import DeckSearchApi from './deck-search.api';

const BASE = 'https://api2.moxfield.com';
const SEARCH_URL = `${BASE}/v2/decks/search-sfw`;
const SEARCH_ANY_URL = `${BASE}/v2/decks/search`;

const api = new DeckSearchApi(new JsonReader());

function requestAt(index: number): Request {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return request;
}

function requestedUrl(index: number): URL {
	return new URL(requestAt(index).url);
}

function lastSearchParameters(): URLSearchParams {
	const request = requests.at(-1);
	if (request === undefined) {
		throw new TypeError('expected a recorded request');
	}

	return new URL(request.url).searchParams;
}

describe('DeckSearchApi.search', () => {
	it('maps q to deckName and does not send q', async () => {
		await api.search({ q: 'lathril' });

		const parameters = lastSearchParameters();
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
		expect(requestedUrl(0).pathname).toBe('/v2/decks/search-sfw');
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

	it('forwards the newer bracket, format and author options', async () => {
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
		await api.search({});
		expect(requestedUrl(0).pathname).toBe('/v2/decks/search-sfw');

		await api.search({ sfw: false });
		expect(requestedUrl(1).pathname).toBe('/v2/decks/search');
	});

	it('sends a GET with the browser User-Agent', async () => {
		await api.search({});

		const request = requestAt(0);

		expect(request.method).toBe('GET');
		expect(request.headers.get('user-agent')).toBe(MOXFIELD_USER_AGENT);
	});

	it('maps q to deckName on searchTop as well', async () => {
		await api.searchTop({ limit: 5, q: 'lathril' });

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.get('deckName')).toBe('lathril');
		expect(parameters.has('q')).toBe(false);
	});

	it('paginates searchTop across pages and truncates to the limit', async () => {
		const pages = new Map([
			[1, deckSearchPage1],
			[2, deckSearchPage2],
		]);
		const resolver = ({ request }: { request: Request }): Response => {
			requests.push(request);
			const pageNumber = Number(new URL(request.url).searchParams.get('pageNumber') ?? '1');

			return Response.json(pages.get(pageNumber) ?? deckSearchPage2);
		};
		network.use(http.get(SEARCH_URL, resolver), http.get(SEARCH_ANY_URL, resolver));

		const result: DeckSearchType = await api.searchTop({ limit: 3, pageSize: 2 });

		expect(requests).toHaveLength(2);
		expect(requestedUrl(0).searchParams.get('pageNumber')).toBe('1');
		expect(requestedUrl(0).searchParams.get('pageSize')).toBe('2');
		expect(requestedUrl(1).searchParams.get('pageNumber')).toBe('2');
		expect(requestedUrl(1).searchParams.get('pageSize')).toBe('2');
		expect(result.data.map(deck => deck.name)).toEqual(['Deck A', 'Deck B', 'Deck C']);
	});
});
