import { tournamentDetail, tournaments } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { NotFoundMoxfieldError, UnauthenticatedMoxfieldError } from '../../error';
import type { TournamentDetailType, TournamentPageType } from '../../schemas/types';

const LIST_URL = `${BASE}/tournaments`;
const DETAIL_URL = `${BASE}/tournaments/${tournamentDetail.id}`;

const api = createApi().tournaments;
const strict = createStrictApi().tournaments;

describe('TournamentsApi.list', () => {
	it('builds the URL with filters and pagination and parses the page', async () => {
		const page: TournamentPageType = await api.list({
			format: 'modern',
			maxDate: '2025-12-31',
			maxPlayers: 64,
			minDate: '2025-01-01',
			minPlayers: 8,
			pageNumber: 2,
			pageSize: 20,
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/tournaments');
		expect(url.searchParams.get('format')).toBe('modern');
		expect(url.searchParams.get('minDate')).toBe('2025-01-01');
		expect(url.searchParams.get('maxDate')).toBe('2025-12-31');
		expect(url.searchParams.get('minPlayers')).toBe('8');
		expect(url.searchParams.get('maxPlayers')).toBe('64');
		expect(url.searchParams.get('pageNumber')).toBe('2');
		expect(url.searchParams.get('pageSize')).toBe('20');
		expect(requests.at(0)?.method).toBe('GET');
		expect(page.totalResults).toBe(tournaments.totalResults);
		expect(page.data).toHaveLength(tournaments.data.length);
		expect(page.data[0]?.id).toBe(tournaments.data[0]?.id);
		expect(page.data[0]?.when).toBeInstanceOf(Date);
		expect(page.data[0]?.createdAtUtc).toBeInstanceOf(Date);
		expect(page.data[0]?.source?.name).toBe('MTGO');
	});

	it('omits empty optional filters and validates the fixture on strict', async () => {
		const page = await strict.list();

		expect(requestedUrl(0).href).toBe(LIST_URL);
		expect(page.data[0]?.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('rejects invalid filters and pagination before sending', async () => {
		expect(await captureError(() => api.list({ pageNumber: 0 }))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.list({ pageSize: 101 }))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.list({ minPlayers: -1 }))).toBeInstanceOf(TypeError);
		expect(await captureError(() => strict.list({ maxPlayers: 1.5 }))).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});

	it('maps a 401 to UnauthenticatedMoxfieldError', async () => {
		network.use(http.get(LIST_URL, () => new Response('unauthorized', { status: 401 })));

		expect(await captureError(() => api.list())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('TournamentsApi.get', () => {
	it('builds the detail URL and parses participants and decks', async () => {
		const detail: TournamentDetailType = await api.get(tournamentDetail.id);

		expect(requestedUrl(0).href).toBe(DETAIL_URL);
		expect(requests.at(0)?.method).toBe('GET');
		expect(detail.id).toBe(tournamentDetail.id);
		expect(detail.when).toBeInstanceOf(Date);
		expect(detail.decks).toHaveLength(tournamentDetail.decks.length);
		expect(detail.decks[0]?.playerName).toBe(tournamentDetail.decks[0]?.playerName);
		expect(detail.decks[0]?.deck?.publicId).toBe(tournamentDetail.decks[0]?.deck?.publicId);
		expect(detail.decks[0]?.draws).toBe(tournamentDetail.decks[0]?.draws);
		expect(detail.decks[1]?.deck).toBeUndefined();
	});

	it('validates the detail fixture on strict and rejects a blank id', async () => {
		const detail = await strict.get(tournamentDetail.id);

		expect(detail.decks[0]?.deck?.createdAtUtc).toBeInstanceOf(Date);
		const error = await captureError(() => api.get(' '));
		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(1);
	});

	it('encodes the id and maps 404 to NotFoundMoxfieldError', async () => {
		await api.get('a/b');
		expect(requestedUrl(0).pathname).toBe('/tournaments/a%2Fb');

		network.use(http.get(`${BASE}/tournaments/missing`, () => new Response('not found', { status: 404 })));

		expect(await captureError(() => api.get('missing'))).toBeInstanceOf(NotFoundMoxfieldError);
	});
});
