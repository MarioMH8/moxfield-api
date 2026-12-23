import { collectionSearch, collectionSearchPublic } from '@test/fixtures';
import network from '@test/setup';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	requestedUrl,
	requests,
	TEST_AUTH,
	without,
} from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { CollectionItemType, CollectionSearchType, PublicCollectionSearchType } from '../../schemas/output';
import { CollectionItemSchema, CollectionSearchSchema, PublicCollectionSearchSchema } from '../../schemas/output';

const COLLECTION_URL = `${BASE}/v1/collections/search`;

const api = createApi({ auth: TEST_AUTH }).collection;
const anonymous = createApi().collection;

describe('CollectionApi.search', () => {
	it('builds the expected URL and parses the page', async () => {
		const page: CollectionSearchType = await api.search({
			condition: 'nearMint',
			finish: 'foil',
			isAlter: false,
			isProxy: false,
			pageNumber: 1,
			pageSize: 3,
			priceMaximum: 50,
			priceMinimum: 1,
			q: 't:creature',
			rarity: 'rare',
			sortColumn: 'cardName',
			sortDirection: 'ascending',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/search');
		expect(url.searchParams.get('q')).toBe('t:creature');
		expect(url.searchParams.get('condition')).toBe('nearMint');
		expect(url.searchParams.get('finish')).toBe('foil');
		expect(url.searchParams.get('rarity')).toBe('rare');
		expect(url.searchParams.get('isAlter')).toBe('false');
		expect(url.searchParams.get('isProxy')).toBe('false');
		expect(url.searchParams.get('priceMinimum')).toBe('1');
		expect(url.searchParams.get('priceMaximum')).toBe('50');
		expect(url.searchParams.get('sortColumn')).toBe('cardName');
		expect(url.searchParams.get('sortDirection')).toBe('ascending');
		expect(url.searchParams.get('pageNumber')).toBe('1');
		expect(url.searchParams.get('pageSize')).toBe('3');

		expect(page.totalResults).toBe(6);
		expect(page.totalPages).toBe(2);
		expect(page.areTotalsPartial).toBe(false);
		expect(page.isEmpty).toBe(false);
		expect(page.totalOverall).toBe(20);
		expect(page.totals?.totalOverall).toBe(20);
		expect(page.data).toHaveLength(3);
	});

	it('does not send the filters that were not provided', async () => {
		await api.search();

		const url = requestedUrl(0);
		expect(url.href).toBe(COLLECTION_URL);
		expect(url.search).toBe('');
	});

	it('sends the session headers', async () => {
		await api.search();

		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
		expect(requests.at(0)?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => anonymous.search());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('rejects an invalid page size without making a request', async () => {
		const error = await captureError(() => api.search({ pageSize: 0 }));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.searchPublic', () => {
	it('builds the expected URL and parses the owner', async () => {
		const page: PublicCollectionSearchType = await api.searchPublic('collection-1-public', {
			pageNumber: 1,
			q: 'sol ring',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/search/collection-1-public');
		expect(url.searchParams.get('q')).toBe('sol ring');
		expect(page.user['userName']).toBe('MoxfieldTester');
		expect(page.data).toHaveLength(2);
		expect(page.isEmpty).toBe(false);
		expect(page.totals?.totalOverall).toBe(page.totalOverall);
	});

	it('encodes the public id once and rejects a blank one', async () => {
		await api.searchPublic('a/b');

		expect(requestedUrl(0).pathname).toBe('/v1/collections/search/a%2Fb');

		const error = await captureError(() => api.searchPublic('  '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(1);
	});
});

describe('collection schemas', () => {
	it('parses a recorded collection page', () => {
		const result = CollectionSearchSchema.safeParse(collectionSearch);

		expect(result.success).toBe(true);
		if (result.success) {
			const item: CollectionItemType = result.data.data[0] as CollectionItemType;
			expect(item.quantity).toBe(2);
			expect(item.language?.code).toBe('en');
			expect(item.createdAtUtc).toBeInstanceOf(Date);
			expect(typeof item.isFoil).toBe('boolean');
			expect(typeof item.isPrefPrinting).toBe('boolean');
			expect(item.rarity).toBe(item.card.rarity);
		}
	});

	it('parses the item references the collection page reads', () => {
		const page = CollectionSearchSchema.parse(collectionSearch);

		expect(page.data[1]?.tradeBinder?.['name']).toBe('Trade binder');
		expect(page.data[2]?.deck?.['id']).toBe('GoaeQ');
	});

	it('parses a recorded public collection page', () => {
		const result = PublicCollectionSearchSchema.safeParse(collectionSearchPublic);

		expect(result.success).toBe(true);
	});

	it('rejects a page or an item missing a required field', () => {
		expect(CollectionSearchSchema.safeParse(without(collectionSearch, 'data')).success).toBe(false);
		expect(CollectionSearchSchema.safeParse(without(collectionSearch, 'totalPrices')).success).toBe(false);
		expect(PublicCollectionSearchSchema.safeParse(without(collectionSearchPublic, 'user')).success).toBe(false);

		const item = collectionSearch.data[0];
		expect(CollectionItemSchema.safeParse(without(item, 'quantity')).success).toBe(false);
		expect(CollectionItemSchema.safeParse(without(item, 'rarity')).success).toBe(false);
		expect(CollectionItemSchema.safeParse(without(item, 'card')).success).toBe(false);
	});

	it('rejects a condition or a game Moxfield does not use', () => {
		const item = collectionSearch.data[0];

		expect(CollectionItemSchema.safeParse({ ...item, condition: 'mintCondition' }).success).toBe(false);
		expect(CollectionItemSchema.safeParse({ ...item, game: 'paperback' }).success).toBe(false);
	});

	it('rejects an unknown option on the strict entrypoint before sending', async () => {
		const strict = createStrictApi({ auth: TEST_AUTH }).collection;

		const error = await captureError(() => strict.search({ page: 1 } as never));

		expect(error).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});

	it('serves an unauthorized answer as UnauthenticatedMoxfieldError', async () => {
		network.use(http.get(COLLECTION_URL, () => new Response('unauthorized', { status: 401 })));

		const error = await captureError(() => api.search());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
