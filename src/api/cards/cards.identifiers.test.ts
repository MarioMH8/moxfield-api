import { cardById, cardBySet, cardCheapest, cardScan } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests, without } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { NotFoundMoxfieldError } from '../../error';
import type { CardScanType, CheapestPrintingsType } from '../../schemas/output';
import { CardScanSchema, CardSchema, CheapestPrintingsSchema } from '../../schemas/output';

const api = createApi().cards;
const strictApi = createStrictApi().cards;

/*
 *The scanner answers `404` for a name it cannot resolve, so the default handler
 *(which always serves the recorded card) is replaced for that case.
 */
function serveUnresolvedScan(): void {
	network.use(
		http.get(`${BASE}/v1/card-scanning/lookup`, ({ request }) => {
			requests.push(request);

			return new HttpResponse('not found', { status: 404 });
		})
	);
}

/*
 *Serves the recorded scan card with a different match kind, for the answers the
 *live endpoint gives when the set narrows the card or does not apply.
 */
function serveScanMatch(match: CardScanType['match']): void {
	network.use(
		http.get(`${BASE}/v1/card-scanning/lookup`, ({ request }) => {
			requests.push(request);

			return HttpResponse.json({ ...cardScan, match });
		})
	);
}

describe('CardsApi.byId', () => {
	it('builds the expected URL and unwraps the card', async () => {
		const card = await api.byId('6gveR');

		expect(requestedUrl(0).pathname).toBe('/v1/cards/6gveR');
		expect(requests.at(0)?.method).toBe('GET');
		expect(card.name).toBe('Searing Soloist');
		expect(card.set).toBe('yfra');
	});

	it('rejects a blank id without making a request', async () => {
		const error = await captureError(() => api.byId('  '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the recorded answer on the strict entrypoint', async () => {
		const card = await strictApi.byId('6gveR');

		expect(card.id).toBe('6gveR');
	});
});

describe('CardsApi.bySet', () => {
	it('builds the expected URL and unwraps the card', async () => {
		const card = await api.bySet('mh1', 254);

		expect(requestedUrl(0).pathname).toBe('/v1/cards/mh1/254');
		expect(requests.at(0)?.method).toBe('GET');
		expect(card.cn).toBe('254');
	});

	it('rejects a blank set code or collector number without making a request', async () => {
		expect(await captureError(() => api.bySet('  ', 254))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.bySet('mh1', '  '))).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the recorded answer on the strict entrypoint', async () => {
		const card = await strictApi.bySet('mh1', 254);

		expect(card.set).toBe('mh1');
	});
});

describe('CardsApi.cheapestPrintings', () => {
	it('sends the ids as one list and unwraps the map', async () => {
		const cheapest: CheapestPrintingsType = await api.cheapestPrintings(['EZyKV', 'LK7Nd']);

		expect(requestedUrl(0).pathname).toBe('/v1/cards/cheapest-printings');
		expect(requestedUrl(0).searchParams.get('uniqueCardIds')).toBe('EZyKV,LK7Nd');
		expect(Object.keys(cheapest).toSorted((left, right) => left.localeCompare(right))).toEqual(['EZyKV', 'LK7Nd']);
		expect(cheapest['EZyKV']?.['cardhoarder']?.cardId).toBe('D8WA5');
		expect(cheapest['EZyKV']?.['cardhoarder']?.price).toBe(0.02);
	});

	it('rejects an empty list without making a request', async () => {
		const error = await captureError(() => api.cheapestPrintings([]));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('rejects a blank id in the list without making a request', async () => {
		const error = await captureError(() => api.cheapestPrintings(['EZyKV', '  ']));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the recorded map on the strict entrypoint', async () => {
		const cheapest = await strictApi.cheapestPrintings(['EZyKV']);

		expect(cheapest['EZyKV']?.['tcgplayer']?.finish).toBe('nonFoil');
	});
});

describe('CardsApi.scan', () => {
	it('builds the expected URL and returns the card with the match kind', async () => {
		const result: CardScanType = await api.scan('Sol Ring');

		expect(requestedUrl(0).pathname).toBe('/v1/card-scanning/lookup');
		expect(requestedUrl(0).searchParams.get('name')).toBe('Sol Ring');
		expect(requests.at(0)?.method).toBe('GET');
		expect(result.card.name).toBe('Sol Ring');
		expect(result.card.set).toBe('trc');
		expect(result.match).toBe('exact');
	});

	it('forwards the set and the collector number when the scanner knows them', async () => {
		await api.scan('Sol Ring', { collectorNumber: 57, set: 'ecc' });

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.get('set')).toBe('ecc');
		expect(parameters.get('cn')).toBe('57');
	});

	it('rejects a blank name without making a request', async () => {
		const error = await captureError(() => api.scan(' '.repeat(3)));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('rejects a collector number without a set without making a request', async () => {
		const error = await captureError(() => api.scan('Sol Ring', { collectorNumber: 57 }));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('rejects a collector number with a blank set without making a request', async () => {
		const error = await captureError(() => api.scan('Sol Ring', { collectorNumber: 57, set: '  ' }));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('returns a set match when only the set narrowed the answer', async () => {
		serveScanMatch('set');

		const result = await api.scan('Sol Ring', { set: 'ecc' });

		expect(requestedUrl(0).searchParams.get('set')).toBe('ecc');
		expect(result.match).toBe('set');
	});

	it('returns a fallback match when the set does not apply', async () => {
		serveScanMatch('fallback');

		const result = await api.scan('Sol Ring', { set: 'zzz' });

		expect(result.match).toBe('fallback');
	});

	it('keeps NotFoundMoxfieldError when the name does not resolve', async () => {
		serveUnresolvedScan();

		const error = await captureError(() => api.scan('Searing Soloist of Nothing'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('validates the recorded answer on the strict entrypoint', async () => {
		const result = await strictApi.scan('Sol Ring');

		expect(result.match).toBe('exact');
	});

	it('validates a set match on the strict entrypoint', async () => {
		serveScanMatch('set');

		const result = await strictApi.scan('Sol Ring', { set: 'ecc' });

		expect(result.match).toBe('set');
	});

	it('validates a fallback match on the strict entrypoint', async () => {
		serveScanMatch('fallback');

		const result = await strictApi.scan('Sol Ring', { set: 'zzz' });

		expect(result.match).toBe('fallback');
	});
});

describe('card identifier fixtures', () => {
	it('carry cards the schema accepts', () => {
		expect(CardSchema.safeParse(cardById.card).success).toBe(true);
		expect(CardSchema.safeParse(cardBySet.card).success).toBe(true);
	});

	it('carry the cheapest-printings map the schema accepts', () => {
		expect(CheapestPrintingsSchema.safeParse(cardCheapest.cheapestPrintings).success).toBe(true);
	});
});

describe('card scan schema', () => {
	it('parses the recorded answer and every observed match kind', () => {
		expect(CardScanSchema.safeParse(cardScan).success).toBe(true);
		for (const match of ['exact', 'set', 'fallback'] as const) {
			expect(CardScanSchema.safeParse({ ...cardScan, match }).success).toBe(true);
		}
	});

	it('rejects an answer missing its card or its match', () => {
		expect(CardScanSchema.safeParse(without(cardScan, 'card')).success).toBe(false);
		expect(CardScanSchema.safeParse(without(cardScan, 'match')).success).toBe(false);
	});

	it('rejects an unknown match kind', () => {
		expect(CardScanSchema.safeParse({ ...cardScan, match: 'fuzzy' }).success).toBe(false);
	});
});
