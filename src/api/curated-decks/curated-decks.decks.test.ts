import network from '@test/setup';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	lastRequest,
	requestedUrl,
	requests,
	TEST_AUTH,
} from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';

const api = createApi({ auth: TEST_AUTH }).curatedDecks;
const strict = createStrictApi({ auth: TEST_AUTH }).curatedDecks;
const anonymous = createApi().curatedDecks;

describe('CuratedDecksApi deck membership', () => {
	it('adds a deck with optional folder and removes it', async () => {
		await api.addDeck('list/a', { deckId: 'deck-1', folder: 'Ramp' });
		expect(requestedUrl(0).pathname).toBe('/v1/curated-decks/list%2Fa/decks');
		expect(lastRequest().method).toBe('POST');
		expect(await lastRequest().json()).toEqual({ deckId: 'deck-1', folder: 'Ramp' });

		await strict.addDeck('list-1', { deckId: 'deck-2' });
		expect(await lastRequest().json()).toEqual({ deckId: 'deck-2' });

		await api.removeDeck('list/a', 'deck/b');
		expect(requestedUrl(2).pathname).toBe('/v1/curated-decks/list%2Fa/decks/deck%2Fb');
		expect(lastRequest().method).toBe('DELETE');
		await strict.removeDeck('list-1', 'deck-2');
	});

	it('rejects blank ids and invalid options before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.addDeck(' ', { deckId: 'deck' })),
			captureError(() => api.addDeck('list', { deckId: ' ' })),
			captureError(() => strict.addDeck('list', { deckId: 'deck', extra: true } as never)),
			captureError(() => api.removeDeck(' ', 'deck')),
			captureError(() => api.removeDeck('list', ' ')),
		]);
		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});
});

describe('CuratedDecksApi reactions', () => {
	it('likes and unlikes a list', async () => {
		await api.like('list/a');
		expect(requestedUrl(0).pathname).toBe('/v1/curated-decks/list%2Fa/like');
		expect(lastRequest().method).toBe('POST');
		await strict.unlike('list-1');
		expect(requestedUrl(1).pathname).toBe('/v1/curated-decks/list-1/unlike');
		expect(lastRequest().method).toBe('POST');
	});

	it('rejects blank ids before sending and requires a session', async () => {
		const invalid = await Promise.all([
			captureError(() => api.like(' ')),
			captureError(() => api.unlike(' ')),
			captureError(() => strict.like(' ')),
		]);
		expect(invalid.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);

		const anonymousErrors = await Promise.all([
			captureError(() => anonymous.addDeck('list', { deckId: 'deck' })),
			captureError(() => anonymous.removeDeck('list', 'deck')),
			captureError(() => anonymous.like('list')),
			captureError(() => anonymous.unlike('list')),
		]);
		expect(anonymousErrors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('maps a 400/401 from Moxfield', async () => {
		network.use(
			http.post(`${BASE}/v1/curated-decks/list/like`, () =>
				Response.json({ '': ['Cannot like your own curated deck list.'] }, { status: 400 })
			)
		);
		expect(await captureError(() => api.like('list'))).toBeInstanceOf(Error);
	});
});
