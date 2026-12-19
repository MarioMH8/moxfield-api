import { cardDetails, cardPriceHistory } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests, without } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { NotFoundMoxfieldError } from '../../error';
import { CardEditionSchema, CardPricePointSchema, CardSchema } from '../../schemas/output';

const api = createApi().cards;
const strictApi = createStrictApi().cards;

/*
 *Overrides the default details handler when a test needs a different answer.
 */
function serveDetails(resolver: () => Response): void {
	network.use(
		http.get(`${BASE}/v2/cards/details/:id`, ({ request }) => {
			requests.push(request);

			return resolver();
		})
	);
}

describe('CardsApi.details', () => {
	it('builds the expected URL and parses the card with its editions', async () => {
		const { card, editions } = await api.details('6gveR');

		expect(requestedUrl(0).pathname).toBe('/v2/cards/details/6gveR');
		expect(requests.at(0)?.method).toBe('GET');
		expect(card.name).toBe('Searing Soloist');
		expect(card.uniqueCardId).toBe('LK7Nd');
		expect(editions).toHaveLength(1);
		expect(editions[0]?.abbreviation).toBe('yfra');
		expect(editions[0]?.releasedAt).toBeInstanceOf(Date);
	});

	it('encodes the id so it cannot alter the route', async () => {
		await api.details('a/b');

		expect(requestedUrl(0).pathname).toBe('/v2/cards/details/a%2Fb');
	});

	it('rejects a blank id without making a request', async () => {
		const error = await captureError(() => api.details('  '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('keeps NotFoundMoxfieldError for an unknown id', async () => {
		serveDetails(() => new HttpResponse('not found', { status: 404 }));

		const error = await captureError(() => api.details('nope'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('validates the recorded payload on the strict entrypoint', async () => {
		const { card, editions } = await strictApi.details('6gveR');

		expect(card.id).toBe('6gveR');
		expect(editions[0]?.cardId).toBe('6gveR');
	});
});

describe('CardsApi.prices', () => {
	it('builds the expected URL and parses the history', async () => {
		const history = await api.prices('LK7Nd');

		expect(requestedUrl(0).pathname).toBe('/v2/cards/LK7Nd/prices');
		expect(requests.at(0)?.method).toBe('GET');
		expect(history).toHaveLength(7);
		expect(history[0]?.date).toBeInstanceOf(Date);
		expect(history[0]?.usd).toBe(0.11);
		expect(history[0]?.ck).toBe(0.49);
	});

	it('keeps the points in the order Moxfield sent them', async () => {
		const history = await api.prices('LK7Nd');
		const days = history.map(point => point.date.getTime());

		expect(days).toEqual(days.toSorted((left, right) => left - right));
	});

	it('rejects a blank id without making a request', async () => {
		const error = await captureError(() => api.prices(''));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the recorded history on the strict entrypoint', async () => {
		const history = await strictApi.prices('LK7Nd');

		expect(history).toHaveLength(7);
		expect(history.at(-1)?.date).toBeInstanceOf(Date);
	});
});

describe('card details and price schemas', () => {
	it('parses the recorded card and its editions', () => {
		expect(CardSchema.safeParse(cardDetails.card).success).toBe(true);
		expect(CardEditionSchema.safeParse(cardDetails.editions[0]).success).toBe(true);
		expect(cardDetails.editions.every(edition => CardEditionSchema.safeParse(edition).success)).toBe(true);
	});

	it('parses every recorded price point', () => {
		expect(cardPriceHistory.every(point => CardPricePointSchema.safeParse(point).success)).toBe(true);
	});

	it('accepts the live foil price fields in a price point', () => {
		const point = {
			...cardPriceHistory[0],
			ck_buy_foil: 2,
			ck_foil: 4.99,
			csi_buy_foil: 1.5,
			csi_foil: 3,
			ct_foil: 4.72,
			eur_foil: 4.03,
			mp_foil: 2.55,
			scg_foil: 4.49,
			scg_foil_buy: 1.5,
			usd_foil: 3.36,
		};

		expect(CardPricePointSchema.safeParse(point).success).toBe(true);
	});

	it('rejects an edition missing a required field', () => {
		expect(CardEditionSchema.safeParse(without(cardDetails.editions[0], 'abbreviation')).success).toBe(false);
		expect(CardEditionSchema.safeParse(without(cardDetails.editions[0], 'cardId')).success).toBe(false);
	});

	it('rejects a price point without its date', () => {
		expect(CardPricePointSchema.safeParse(without(cardPriceHistory[0], 'date')).success).toBe(false);
	});
});
