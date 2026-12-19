import { cardSearch } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests, without } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { NotFoundMoxfieldError } from '../../error';
import type { CardSearchType } from '../../schemas/output';
import { CardSearchResultSchema, CardSearchSchema } from '../../schemas/output';

const SEARCH_URL = `${BASE}/v2/cards/search`;

const api = createApi().cards;
const strictApi = createStrictApi().cards;

/*
 *Overrides the default search handler when a test needs a different answer.
 */
function serveSearch(resolver: () => Response): void {
	network.use(
		http.get(SEARCH_URL, ({ request }) => {
			requests.push(request);

			return resolver();
		})
	);
}

describe('CardsApi.search', () => {
	it('builds the expected URL and returns the page of cards', async () => {
		const page: CardSearchType = await api.search('sol ring');

		expect(requestedUrl(0).href).toBe(`${SEARCH_URL}?q=sol+ring`);
		expect(requests.at(0)?.method).toBe('GET');
		expect(page.totalCards).toBe(3);
		expect(page.hasMore).toBe(false);
		expect(page.data.map(card => card.name)).toEqual(['Searing Soloist', 'Solemn Offering', 'Sol Ring']);
	});

	it('parses the card fields, including the legalities and the release date', async () => {
		const page = await api.search('sol ring');

		expect(page.data[2]?.id).toBe('DA2K5');
		expect(page.data[2]?.uniqueCardId).toBe('EZyKV');
		expect(page.data[2]?.set).toBe('ecc');
		expect(page.data[2]?.rarity).toBe('uncommon');
		expect(page.data[2]?.legalities.commander).toBe('legal');
		expect(page.data[2]?.released_at).toBeInstanceOf(Date);
	});

	it('sends the page number as page', async () => {
		await api.search('t:goblin cmc<=2', { pageNumber: 3 });

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.get('q')).toBe('t:goblin cmc<=2');
		expect(parameters.get('page')).toBe('3');
	});

	it('does not send a page when none was given', async () => {
		await api.search('sol ring');

		expect(requestedUrl(0).searchParams.has('page')).toBe(false);
	});

	it('trims the query', async () => {
		await api.search('  sol ring  ');

		expect(requestedUrl(0).searchParams.get('q')).toBe('sol ring');
	});

	it('rejects a blank query without making a request', async () => {
		const error = await captureError(() => api.search(' '.repeat(3)));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('rejects an invalid page number without making a request', async () => {
		const error = await captureError(() => api.search('sol ring', { pageNumber: 0 }));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('keeps NotFoundMoxfieldError when Moxfield cannot answer the query', async () => {
		serveSearch(() => HttpResponse.json({ details: 'Invalid query', status: 404 }, { status: 404 }));

		const error = await captureError(() => api.search('q:'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('maps the 200 no-match payload to NotFoundMoxfieldError on both entrypoints', async () => {
		serveSearch(() =>
			HttpResponse.json({
				code: 'not_found',
				details: 'Your query didn’t match any cards.',
				status: 404,
			})
		);

		expect(await captureError(() => api.search('zzzzzzzzzzzzzz'))).toBeInstanceOf(NotFoundMoxfieldError);
		expect(await captureError(() => strictApi.search('zzzzzzzzzzzzzz'))).toBeInstanceOf(NotFoundMoxfieldError);
	});

	it('validates the recorded page on the strict entrypoint', async () => {
		const page = await strictApi.search('sol ring');

		expect(page.data).toHaveLength(3);
		expect(page.data[2]?.name).toBe('Sol Ring');
	});
});

describe('card search schema', () => {
	it('parses a recorded search page', () => {
		const result = CardSearchSchema.safeParse(cardSearch);

		expect(CardSearchResultSchema.safeParse(cardSearch).success).toBe(true);
		expect(
			CardSearchResultSchema.safeParse({ code: 'not_found', details: 'No matches', status: 404 }).success
		).toBe(true);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.totalCards).toBe(3);
		}
	});

	it('rejects a page missing a required field', () => {
		expect(CardSearchSchema.safeParse(without(cardSearch, 'totalCards')).success).toBe(false);
		expect(CardSearchSchema.safeParse(without(cardSearch, 'hasMore')).success).toBe(false);
		expect(CardSearchSchema.safeParse(without(cardSearch, 'data')).success).toBe(false);
	});
});
