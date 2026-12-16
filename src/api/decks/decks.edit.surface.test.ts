import { describe, expect, it } from 'bun:test';

import { deckBulkEditResult, deckList } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';
import { DeckBulkEditResultSchema, DeckListSchema } from '../../schema';

const DECK = { id: 'deck-06', publicId: 'deck-06-public', version: 1 };
const VIEW_SETTINGS = {
	collectionStyle: 'paper',
	foilMode: 'show',
	groupBy: 'cardType',
	ignoreAuthorOverrides: false,
	sortBy: 'alphabetical',
	useMana: true,
	usePrice: true,
	useSet: false,
	viewMode: 'table',
};

interface Answer {
	body: unknown;
	method: string;
	path: string;
}

const ANSWERS: readonly Answer[] = [
	{ body: deckList, method: 'PUT', path: '/v2/decks/deck-06' },
	{ body: deckList, method: 'PUT', path: '/v2/decks/deck-06/visibility' },
	{ body: deckBulkEditResult, method: 'PUT', path: '/v3/decks/deck-06-public/bulk-edit' },
	{ body: undefined, method: 'PUT', path: '/v2/decks/all/deck-06/view-settings' },
	{ body: undefined, method: 'DELETE', path: '/v2/decks/all/deck-06/view-settings' },
	{ body: undefined, method: 'PUT', path: '/v2/decks/deck-06/view-settings' },
	{ body: undefined, method: 'DELETE', path: '/v2/decks/deck-06/view-settings' },
];

function editFetcher(calls: { method: string; path: string }[]): typeof fetch {
	return ((input: Request | string | URL, init?: RequestInit) => {
		const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
		const method = init?.method ?? 'GET';
		calls.push({ method, path: url.pathname });

		const answer = ANSWERS.find(candidate => candidate.method === method && candidate.path === url.pathname);
		if (answer === undefined) {
			return Promise.resolve(new Response('not found', { status: 404 }));
		}
		if (answer.body === undefined) {
			return Promise.resolve(new Response(undefined, { status: 204 }));
		}

		return Promise.resolve(Response.json(answer.body as Record<string, unknown>));
	}) as typeof fetch;
}

describe('deck edit surface on the strict entrypoint', () => {
	it('validates every deck edit and view-settings call against its fixture', async () => {
		const calls: { method: string; path: string }[] = [];
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: 'APbWA' },
			fetcher: editFetcher(calls),
		});

		const updated = await api.decks.update(DECK, {
			description: '',
			format: 'commander',
			hubs: ['Commander'],
			name: 'Deck',
			visibility: 'public',
		});
		const visibility = await api.decks.setVisibility(DECK, 'unlisted');
		const saved = await api.decks.saveBoards(DECK, { boards: { mainboard: '1 Island' } });
		await api.decks.setViewSettings(DECK, VIEW_SETTINGS);
		await api.decks.resetViewSettings(DECK);
		await api.decks.setMyViewSettings(DECK, VIEW_SETTINGS);
		await api.decks.resetMyViewSettings(DECK);

		expect(updated.id).toBe('GoaeQ');
		expect(visibility.publicId).toBe('oEWXWHM5eEGMmopExLWRCA');
		expect(saved.isSuccessful).toBe(true);
		const called = calls.map(call => `${call.method} ${call.path}`);
		called.sort((left, right) => left.localeCompare(right));
		const expected = ANSWERS.map(answer => `${answer.method} ${answer.path}`);
		expected.sort((left, right) => left.localeCompare(right));
		expect(called).toEqual(expected);
	});

	it('parses both edit fixtures and rejects them when a required field is gone', () => {
		expect(DeckListSchema.safeParse(deckList).success).toBe(true);
		expect(DeckBulkEditResultSchema.safeParse(deckBulkEditResult).success).toBe(true);

		const deck = Object.fromEntries(Object.entries(deckList).filter(([key]) => key !== 'id'));
		expect(DeckListSchema.safeParse(deck).success).toBe(false);
		const result = Object.fromEntries(Object.entries(deckBulkEditResult).filter(([key]) => key !== 'isSuccessful'));
		expect(DeckBulkEditResultSchema.safeParse(result).success).toBe(false);
	});
});
