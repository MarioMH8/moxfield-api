import { cardLookup, cardNamedFuzzy } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { NotFoundMoxfieldError } from '../../error';
import type { CardType } from '../../schemas/output';
import { CardNamedResultSchema, CardSchema } from '../../schemas/output';

const LOOKUP_URL = `${BASE}/v2/cards/lookup`;
const NAMED_URL = `${BASE}/v2/cards/named`;

const api = createApi().cards;
const strictApi = createStrictApi().cards;

/*
 *Overrides the default lookup handler when a test needs a different answer.
 */
function serveLookup(resolver: () => Response): void {
	network.use(
		http.get(LOOKUP_URL, ({ request }) => {
			requests.push(request);

			return resolver();
		})
	);
}

/*
 *Overrides the default fuzzy-name handler when a test needs a different answer.
 */
function serveNamed(resolver: () => Response): void {
	network.use(
		http.get(NAMED_URL, ({ request }) => {
			requests.push(request);

			return resolver();
		})
	);
}

describe('CardsApi.lookup', () => {
	it('sends the name and parses the card', async () => {
		const card: CardType = await api.lookup({ name: 'Sol Ring' });

		expect(requestedUrl(0).href).toBe(`${LOOKUP_URL}?name=Sol+Ring`);
		expect(requests.at(0)?.method).toBe('GET');
		expect(card.name).toBe('Sol Ring');
		expect(card.set).toBe('c14');
		expect(card.cn).toBe('270');
	});

	it('narrows the answer with the set and the collector number', async () => {
		await api.lookup({ collectorNumber: 57, name: 'Sol Ring', set: 'ecc' });

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.get('name')).toBe('Sol Ring');
		expect(parameters.get('set')).toBe('ecc');
		expect(parameters.get('cn')).toBe('57');
	});

	it('does not send the set or the collector number when they are absent', async () => {
		await api.lookup({ name: 'Sol Ring' });

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.has('set')).toBe(false);
		expect(parameters.has('cn')).toBe(false);
	});

	it('rejects a blank name without making a request', async () => {
		const error = await captureError(() => api.lookup({ name: '  ' }));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('keeps NotFoundMoxfieldError when no printing matches', async () => {
		serveLookup(() => HttpResponse.json({ details: 'No cards found', status: 404 }, { status: 404 }));

		const error = await captureError(() => api.lookup({ name: 'Zora, Spider Fancier' }));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('validates the recorded card on the strict entrypoint', async () => {
		const card = await strictApi.lookup({ name: 'Sol Ring' });

		expect(card.uniqueCardId).toBe('EZyKV');
	});
});

describe('CardsApi.named', () => {
	it('sends the fuzzy name and parses the card', async () => {
		const card: CardType = await api.named('sol rin');

		expect(requestedUrl(0).href).toBe(`${NAMED_URL}?fuzzy=sol+rin`);
		expect(requests.at(0)?.method).toBe('GET');
		expect(card.name).toBe('Sol Ring');
	});

	it('forwards the set to restrict the answer', async () => {
		await api.named('sol rin', { set: 'ecc' });

		expect(requestedUrl(0).searchParams.get('set')).toBe('ecc');
	});

	it('rejects a blank name without making a request', async () => {
		const error = await captureError(() => api.named(' '.repeat(3)));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('keeps NotFoundMoxfieldError when nothing matches', async () => {
		serveNamed(() => new HttpResponse('not found', { status: 404 }));

		const error = await captureError(() => api.named('zzzzzz'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('maps the 200 null answer to NotFoundMoxfieldError on both entrypoints', async () => {
		// eslint-disable-next-line unicorn/no-null -- Moxfield answers a JSON null body when nothing matches
		serveNamed(() => HttpResponse.json(null));

		expect(await captureError(() => api.named('zzzzzzzzzz'))).toBeInstanceOf(NotFoundMoxfieldError);
		expect(await captureError(() => strictApi.named('zzzzzzzzzz'))).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('maps the 200 not-found payload to NotFoundMoxfieldError on both entrypoints', async () => {
		serveNamed(() =>
			HttpResponse.json({
				code: 'not_found',
				details: 'Too many cards match ambiguous name “sol”.',
				status: 404,
				type: 'ambiguous',
			})
		);

		expect(await captureError(() => api.named('sol'))).toBeInstanceOf(NotFoundMoxfieldError);
		expect(await captureError(() => strictApi.named('sol'))).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('validates the recorded card on the strict entrypoint', async () => {
		const card = await strictApi.named('sol rin');

		expect(card.name).toBe('Sol Ring');
	});
});

describe('card lookup and fuzzy-name fixtures', () => {
	it('parse as cards', () => {
		expect(CardSchema.safeParse(cardLookup).success).toBe(true);
		expect(CardNamedResultSchema.safeParse(cardNamedFuzzy).success).toBe(true);
		// eslint-disable-next-line unicorn/no-null -- the endpoint answers a JSON null body when nothing matches
		expect(CardNamedResultSchema.safeParse(null).success).toBe(true);
		expect(
			CardNamedResultSchema.safeParse({
				code: 'not_found',
				details: 'No cards found',
				status: 404,
				type: 'ambiguous',
			}).success
		).toBe(true);
	});
});
