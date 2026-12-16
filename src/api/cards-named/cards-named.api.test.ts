import { cardsNamed } from '@test/fixtures';
import network from '@test/setup';
import { captureError, createApi, createStrictApi, recordRequest, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { CardSchema } from '../../schema';

const BASE = 'https://api2.moxfield.com';
const NAMED_URL = `${BASE}/v3/cards/named`;

const api = createApi().cardsNamed;

describe('CardsNamedApi', () => {
	it('sends the name and the default count, then parses the cards', async () => {
		const result = await api.findByName('  Kroxa  ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).pathname).toBe('/v3/cards/named');
		expect(requestedUrl(0).searchParams.get('q')).toBe('  Kroxa  ');
		expect(requestedUrl(0).searchParams.get('count')).toBe('10');
		expect(result.cards).toHaveLength(1);
		expect(result.cards[0]?.name).toContain('Kroxa');
		expect(result.cards[0]?.id).toBe('LGNXZ');
	});

	it('forwards an explicit count and encodes the name in the query', async () => {
		await api.findByName('Atraxa, Praetors Voice', 3);

		const url = requestedUrl(0);
		expect(url.searchParams.get('q')).toBe('Atraxa, Praetors Voice');
		expect(url.searchParams.get('count')).toBe('3');
		expect(url.search).toContain('count=3');
	});

	it('findFirstByName requests one card and returns it', async () => {
		const card = await api.findFirstByName('Kroxa');

		expect(requestedUrl(0).searchParams.get('count')).toBe('1');
		expect(card?.id).toBe('LGNXZ');
	});

	it('findFirstByName returns undefined when the answer carries no cards', async () => {
		network.use(
			http.get(NAMED_URL, ({ request }) => {
				recordRequest(request);

				return HttpResponse.json({ cards: [] });
			})
		);

		expect(await api.findFirstByName('Unknown Card')).toBeUndefined();
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = createStrictApi().cardsNamed;

		const result = await strict.findByName('Kroxa');
		const card = await strict.findFirstByName('Kroxa');

		expect(result.cards[0]?.uniqueCardId).toBe('EgDRZ');
		expect(card?.scryfall_id).toBe('cee0459b-9aac-4d2f-abe4-4d5fedde7eb8');
	});

	it('parses the fixture card', () => {
		expect(CardSchema.safeParse(cardsNamed.cards[0]).success).toBe(true);
		expect(cardsNamed.cards[0]?.name).toContain('Kroxa');
		expect(cardsNamed.cards[0]?.id).toBe('LGNXZ');
	});

	it('rejects an answer without its cards field on the strict entrypoint', async () => {
		network.use(
			http.get(NAMED_URL, ({ request }) => {
				recordRequest(request);

				return HttpResponse.json({});
			})
		);

		const error = await captureError(() => createStrictApi().cardsNamed.findByName('Kroxa'));

		expect(error).toBeInstanceOf(Error);
		expect(requests).toHaveLength(1);
	});
});
