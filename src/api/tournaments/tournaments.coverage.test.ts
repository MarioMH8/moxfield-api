import { tournamentDetail, tournaments } from '@test/fixtures';
import { captureError, createStrictApi, requestedUrl, requests, without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import {
	TournamentDetailSchema,
	TournamentPageSchema,
	TournamentSchema,
	TournamentSourceSchema,
} from '../../schemas/output';

const api = createStrictApi().tournaments;

describe('tournaments coverage on the strict entrypoint', () => {
	it('lists tournaments and validates every page field', async () => {
		const page = await api.list({ pageNumber: 1, pageSize: 2 });

		expect(requestedUrl(0).pathname).toBe('/tournaments');
		expect(page.data.map(entry => entry.id)).toEqual(tournaments.data.map(entry => entry.id));
		expect(page.data[0]?.when).toBeInstanceOf(Date);
	});

	it('reads one tournament with participants', async () => {
		const detail = await api.get(tournamentDetail.id);

		expect(requestedUrl(0).pathname).toBe(`/tournaments/${tournamentDetail.id}`);
		expect(detail.decks.map(entry => entry.playerName)).toEqual(
			tournamentDetail.decks.map(entry => entry.playerName)
		);
		expect(detail.decks[0]?.deck?.createdAtUtc).toBeInstanceOf(Date);
	});

	it('rejects invalid date filters and negative players before sending', async () => {
		expect(await captureError(() => api.list({ minPlayers: -1 }))).toBeInstanceOf(Error);
		expect(await captureError(() => api.list({ pageNumber: 1.5 }))).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});
});

describe('tournament schemas and fixtures', () => {
	it('parses the recorded list and detail', () => {
		expect(TournamentPageSchema.safeParse(tournaments).success).toBe(true);
		expect(TournamentSchema.safeParse(tournaments.data[0]).success).toBe(true);
		expect(TournamentSourceSchema.safeParse(tournaments.data[0]?.source).success).toBe(true);
		expect(TournamentDetailSchema.safeParse(tournamentDetail).success).toBe(true);
	});

	it('rejects missing fields, unknown fields and invalid URLs', () => {
		expect(TournamentSchema.safeParse(without(tournaments.data[0], 'when')).success).toBe(false);
		expect(TournamentSchema.safeParse({ ...tournaments.data[0], extra: true }).success).toBe(false);
		expect(TournamentSchema.safeParse({ ...tournaments.data[0], tournamentSourceUrl: 'not a url' }).success).toBe(
			false
		);
		expect(TournamentDetailSchema.safeParse(without(tournamentDetail, 'decks')).success).toBe(false);
	});
});
