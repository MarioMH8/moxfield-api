import { leaSet } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { NotFoundMoxfieldError, UnauthenticatedMoxfieldError } from '../../error';

const SET_URL = `${BASE}/sets/lea`;

const api = createApi().sets;
const strict = createStrictApi().sets;

describe('SetsApi.get', () => {
	it('builds the expected URL and parses the set with its cards', async () => {
		const { cards, set } = await api.get('lea');

		const url = requestedUrl(0);
		expect(url.href).toBe(SET_URL);
		expect(url.pathname).toBe('/sets/lea');
		expect(requests.at(0)?.method).toBe('GET');
		expect(set.id).toBe(leaSet.set.id);
		expect(set.abbreviation).toBe('lea');
		expect(set.name).toBe('Limited Edition Alpha');
		expect(set.setType).toBe('core');
		expect(set.releasedAt).toBeInstanceOf(Date);
		expect(cards).toHaveLength(leaSet.cards.length);
		expect(cards.map(card => card.name)).toEqual(leaSet.cards.map(card => card.name));
		expect(cards[1]?.power).toBeDefined();
	});

	it('validates the recorded fixture on the strict entrypoint', async () => {
		const { cards, set } = await strict.get('lea');

		expect(set.abbreviation).toBe('lea');
		expect(cards).toHaveLength(leaSet.cards.length);
	});

	it('rejects a blank code before sending and encodes the code once', async () => {
		await api.get('a/b');
		expect(requestedUrl(0).pathname).toBe('/sets/a%2Fb');

		const error = await captureError(() => api.get('  '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(1);
	});

	it('maps a 404 to NotFoundMoxfieldError and a 401 to UnauthenticatedMoxfieldError', async () => {
		network.use(
			http.get(`${BASE}/sets/missing`, () => new Response('not found', { status: 404 })),
			http.get(`${BASE}/sets/private`, () => new Response('unauthorized', { status: 401 }))
		);

		const notFound = await captureError(() => api.get('missing'));
		const unauthorized = await captureError(() => api.get('private'));

		expect(notFound).toBeInstanceOf(NotFoundMoxfieldError);
		expect(unauthorized).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
