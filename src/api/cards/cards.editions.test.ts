import { cardEditions, cardRulings } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests, without } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import type { CardEditionType, CardRulingType } from '../../schemas/output';
import { CardEditionSchema, CardRulingSchema } from '../../schemas/output';

const api = createApi().cards;
const strictApi = createStrictApi().cards;

/*
 *Moxfield answers an empty list for a card without rulings, so the default
 *handler (which serves the recorded ones) is replaced here.
 */
function serveNoRulings(): void {
	network.use(
		http.get(`${BASE}/v3/cards/rulings/:uniqueCardId`, ({ request }) => {
			requests.push(request);

			return Response.json([]);
		})
	);
}

describe('CardsApi.editions', () => {
	it('builds the expected URL and parses the printings', async () => {
		const editions: CardEditionType[] = await api.editions('LK7Nd');

		expect(requestedUrl(0).pathname).toBe('/v3/cards/editions/LK7Nd');
		expect(requests.at(0)?.method).toBe('GET');
		expect(editions).toHaveLength(1);
		expect(editions[0]?.cardId).toBe('6gveR');
		expect(editions[0]?.abbreviation).toBe('yfra');
		expect(editions[0]?.cn).toBe('13');
		expect(editions[0]?.releasedAt).toBeInstanceOf(Date);
	});

	it('encodes the id so it cannot alter the route', async () => {
		await api.editions('a/b');

		expect(requestedUrl(0).pathname).toBe('/v3/cards/editions/a%2Fb');
	});

	it('rejects a blank id without making a request', async () => {
		const error = await captureError(() => api.editions('  '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the recorded list on the strict entrypoint', async () => {
		const editions = await strictApi.editions('LK7Nd');

		expect(editions[0]?.uniqueCardId).toBe('LK7Nd');
	});
});

describe('CardsApi.rulings', () => {
	it('builds the expected URL and parses the rulings', async () => {
		const rulings: CardRulingType[] = await api.rulings('kpxN0');

		expect(requestedUrl(0).pathname).toBe('/v3/cards/rulings/kpxN0');
		expect(requests.at(0)?.method).toBe('GET');
		expect(rulings).toHaveLength(5);
		expect(rulings[0]?.source).toBe('wotc');
		expect(rulings[0]?.publishedAt).toBeInstanceOf(Date);
		expect(rulings[0]?.comment).toContain('Animate Dead');
	});

	it('answers an empty list for a card without rulings', async () => {
		serveNoRulings();

		const rulings = await api.rulings('LK7Nd');

		expect(rulings).toEqual([]);
	});

	it('rejects a blank id without making a request', async () => {
		const error = await captureError(() => api.rulings('  '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the recorded rulings on the strict entrypoint', async () => {
		const rulings = await strictApi.rulings('kpxN0');

		expect(rulings).toHaveLength(5);
		expect(rulings.at(-1)?.publishedAt).toBeInstanceOf(Date);
	});
});

describe('card edition and ruling schemas', () => {
	it('parse the recorded payloads', () => {
		expect(cardEditions.every(edition => CardEditionSchema.safeParse(edition).success)).toBe(true);
		expect(cardRulings.every(ruling => CardRulingSchema.safeParse(ruling).success)).toBe(true);
	});

	it('reject a ruling missing a required field', () => {
		expect(CardRulingSchema.safeParse(without(cardRulings[0], 'comment')).success).toBe(false);
		expect(CardRulingSchema.safeParse(without(cardRulings[0], 'source')).success).toBe(false);
		expect(CardRulingSchema.safeParse(without(cardRulings[0], 'publishedAt')).success).toBe(false);
	});
});
