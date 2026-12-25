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

describe('CuratedDecksApi.create', () => {
	it('posts the complete payload, trims the name and returns the new id', async () => {
		const created = await api.create({
			deckId: 'deck-1',
			description: 'Ramp lists',
			name: '  Ramp  ',
			notes: 'private notes',
			visibility: 'public',
		});

		expect(requestedUrl(0).pathname).toBe('/v1/curated-decks');
		expect(lastRequest().method).toBe('POST');
		expect(await lastRequest().json()).toEqual({
			deckId: 'deck-1',
			description: 'Ramp lists',
			name: 'Ramp',
			notes: 'private notes',
			visibility: 'public',
		});
		expect(created.id).toBe('JoXWA');

		await strict.create({ name: 'Minimal' });
		expect(await lastRequest().json()).toEqual({ name: 'Minimal' });
	});

	it('rejects blank names and invalid options before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.create({ name: ' ' })),
			captureError(() => strict.create({ extra: true, name: 'X' } as never)),
			captureError(() => strict.create({ name: 'X', visibility: 'hidden' as never })),
		]);
		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});
});

describe('CuratedDecksApi.update and delete', () => {
	it('updates only provided fields and deletes with a blank-id guard', async () => {
		await api.update('a/b', { description: 'Updated', name: ' New name ', visibility: 'unlisted' });
		expect(requestedUrl(0).pathname).toBe('/v1/curated-decks/a%2Fb');
		expect(lastRequest().method).toBe('PUT');
		expect(await lastRequest().json()).toEqual({
			description: 'Updated',
			name: 'New name',
			visibility: 'unlisted',
		});

		await strict.update('id-1', { name: 'Renamed', notes: 'Only notes' });
		expect(await lastRequest().json()).toEqual({ name: 'Renamed', notes: 'Only notes' });

		await api.delete('a/b');
		expect(requestedUrl(2).pathname).toBe('/v1/curated-decks/a%2Fb');
		expect(lastRequest().method).toBe('DELETE');
		await strict.delete('id-2');
	});

	it('rejects invalid ids, names and options without sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.update(' ', { name: 'X' })),
			captureError(() => api.update('id', { name: ' ' })),
			captureError(() => strict.update('id', { extra: true } as never)),
			captureError(() => api.delete(' ')),
			captureError(() => strict.delete(' ')),
		]);
		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('requires a session for writes and maps 401', async () => {
		const errors = await Promise.all([
			captureError(() => anonymous.create({ name: 'X' })),
			captureError(() => anonymous.update('id', { name: 'X' })),
			captureError(() => anonymous.delete('id')),
		]);
		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);

		network.use(http.post(`${BASE}/v1/curated-decks`, () => new Response('unauthorized', { status: 401 })));
		expect(await captureError(() => api.create({ name: 'X' }))).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
