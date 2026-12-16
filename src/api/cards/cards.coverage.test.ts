import {
	cardById,
	cardBySet,
	cardCheapest,
	cardDetails,
	cardEditions,
	cardLookup,
	cardNamedFuzzy,
	cardPriceHistory,
	cardRulings,
	cardScan,
	cardSearch,
} from '@test/fixtures';
import { captureError, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';

import {
	CardEditionSchema,
	CardPricePointSchema,
	CardRulingSchema,
	CardScanSchema,
	CardSchema,
	CardSearchSchema,
	CheapestPrintingsSchema,
} from '../../schemas/output';

const api = createStrictApi().cards;

/*
 * Every card read on `moxfield-api/strict` against its recorded payload, so a
 * fixture that stops matching its schema fails here before a live request would
 * tell anyone.
 */
describe('cards coverage on the strict entrypoint', () => {
	it('searches and validates the page', async () => {
		const page = await api.search('sol ring');

		expect(requestedUrl(0).pathname).toBe('/v2/cards/search');
		expect(page.data.map(card => card.name)).toEqual(['Searing Soloist', 'Solemn Offering', 'Sol Ring']);
	});

	it('resolves a printing by name and narrows it by set', async () => {
		const card = await api.lookup({ collectorNumber: 57, name: 'Sol Ring', set: 'ecc' });

		expect(requestedUrl(0).pathname).toBe('/v2/cards/lookup');
		expect(card.name).toBe('Sol Ring');
	});

	it('resolves a card from a partial name', async () => {
		const card = await api.named('sol rin');

		expect(requestedUrl(0).pathname).toBe('/v2/cards/named');
		expect(card.set).toBe('trc');
	});

	it('reads the card page with its printings', async () => {
		const { card, editions } = await api.details('6gveR');

		expect(requestedUrl(0).pathname).toBe('/v2/cards/details/6gveR');
		expect(card.uniqueCardId).toBe('LK7Nd');
		expect(editions).toHaveLength(1);
	});

	it('reads the daily price history', async () => {
		const history = await api.prices('LK7Nd');

		expect(requestedUrl(0).pathname).toBe('/v2/cards/LK7Nd/prices');
		expect(history).toHaveLength(7);
		expect(history[0]?.date).toBeInstanceOf(Date);
	});

	it('lists the printings of one card', async () => {
		const editions = await api.editions('LK7Nd');

		expect(requestedUrl(0).pathname).toBe('/v3/cards/editions/LK7Nd');
		expect(editions[0]?.abbreviation).toBe('yfra');
	});

	it('lists the rulings of one card', async () => {
		const rulings = await api.rulings('kpxN0');

		expect(requestedUrl(0).pathname).toBe('/v3/cards/rulings/kpxN0');
		expect(rulings[0]?.source).toBe('wotc');
	});

	it('resolves a card by id and by set', async () => {
		const byId = await api.byId('6gveR');
		const bySet = await api.bySet('mh1', 254);

		expect(requestedUrl(0).pathname).toBe('/v1/cards/6gveR');
		expect(requestedUrl(1).pathname).toBe('/v1/cards/mh1/254');
		expect(byId.id).toBe('6gveR');
		expect(bySet.cn).toBe('254');
	});

	it('answers the cheapest printings of a list', async () => {
		const cheapest = await api.cheapestPrintings(['EZyKV', 'LK7Nd']);

		expect(requestedUrl(0).pathname).toBe('/v1/cards/cheapest-printings');
		expect(requestedUrl(0).searchParams.get('uniqueCardIds')).toBe('EZyKV,LK7Nd');
		expect(Object.keys(cheapest)).toHaveLength(2);
	});

	it('resolves the name a scanner read', async () => {
		const { card, match } = await api.scan('Sol Ring');

		expect(requestedUrl(0).pathname).toBe('/v1/card-scanning/lookup');
		expect(card.name).toBe('Sol Ring');
		expect(match).toBe('exact');
	});

	it('sends no request when a required value is blank', async () => {
		/*
		 *Each rejection is a local `TypeError`, so nothing reaches the network.
		 */
		const calls = [
			() => api.search(''),
			() => api.lookup({ name: ' ' }),
			() => api.named(' '),
			() => api.details(' '),
			() => api.prices(' '),
			() => api.editions(' '),
			() => api.rulings(' '),
			() => api.byId(' '),
			() => api.bySet(' ', 1),
			() => api.cheapestPrintings([]),
			() => api.scan(' '),
		];

		const errors = await Promise.all(calls.map(call => captureError(call)));

		expect(errors.filter(error => error instanceof TypeError)).toHaveLength(calls.length);
		expect(requests).toHaveLength(0);
	});
});

describe('card fixtures and schemas', () => {
	it('parse every recorded card payload', () => {
		expect(CardSearchSchema.safeParse(cardSearch).success).toBe(true);
		expect(CardSchema.safeParse(cardLookup).success).toBe(true);
		expect(CardSchema.safeParse(cardNamedFuzzy).success).toBe(true);
		expect(CardSchema.safeParse(cardDetails.card).success).toBe(true);
		expect(CardSchema.safeParse(cardById.card).success).toBe(true);
		expect(CardSchema.safeParse(cardBySet.card).success).toBe(true);
		expect(CardScanSchema.safeParse(cardScan).success).toBe(true);
	});

	it('parse the edition, ruling, price and cheapest payloads', () => {
		expect(cardDetails.editions.every(edition => CardEditionSchema.safeParse(edition).success)).toBe(true);
		expect(cardEditions.every(edition => CardEditionSchema.safeParse(edition).success)).toBe(true);
		expect(CardEditionSchema.safeParse({ ...cardEditions[0], frame_effects: ['showcase'] }).success).toBe(true);
		expect(cardRulings.every(ruling => CardRulingSchema.safeParse(ruling).success)).toBe(true);
		expect(cardPriceHistory.every(point => CardPricePointSchema.safeParse(point).success)).toBe(true);
		expect(CheapestPrintingsSchema.safeParse(cardCheapest.cheapestPrintings).success).toBe(true);
	});

	it('reject a card with an unknown field on the strict entrypoint', () => {
		expect(CardSchema.safeParse({ ...cardLookup, notAField: true }).success).toBe(false);
	});
});
