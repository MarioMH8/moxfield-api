import {
	collectionSearch,
	collectionSearchPublic,
	preferredPrinting,
	preferredPrintings,
	tradeBinders,
	tradeBinderSearch,
	wishlist,
} from '@test/fixtures';
import { captureError, createStrictApi, requestedUrl, requests, TEST_AUTH, without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';
import {
	CollectionSearchSchema,
	PreferredPrintingPageSchema,
	PublicCollectionSearchSchema,
	TradeBinderSchema,
	TradeBinderSearchSchema,
} from '../../schemas/output';

const api = createStrictApi({ auth: TEST_AUTH }).collection;
const anonymous = createStrictApi().collection;
const strictWishlist = createStrictApi({ auth: TEST_AUTH }).wishlist;
const strictTradeBinders = createStrictApi({ auth: TEST_AUTH }).tradeBinders;

/*
 * Every collection, wish list and trade binder read on `moxfield-api/strict`
 * against its fixture, so a payload that stops matching its schema fails here
 * before a live request would tell anyone.
 */
describe('collection read coverage on the strict entrypoint', () => {
	it('searches the private collection with the shared filters', async () => {
		const page = await api.search({ condition: 'nearMint', pageNumber: 1, q: 't:creature' });

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/search');
		expect(url.searchParams.get('q')).toBe('t:creature');
		expect(url.searchParams.get('condition')).toBe('nearMint');
		expect(page.data).toHaveLength(collectionSearch.data.length);
		expect(page.totalOverall).toBe(20);
	});

	it('searches a public collection with the same options', async () => {
		const page = await api.searchPublic('collection-1-public', { pageNumber: 1, q: 'sol ring' });

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/search/collection-1-public');
		expect(url.searchParams.get('q')).toBe('sol ring');
		expect(page.user['userName']).toBe('MoxfieldTester');
	});

	it('reads the wish list, its preferred printings page and one preferred printing', async () => {
		const list = await strictWishlist.get();
		const page = await strictWishlist.preferredPrintings({ filter: 'Searing', pageNumber: 2, pageSize: 10 });
		const printing = await strictWishlist.preferredPrinting('LK7Nd');

		expect(requestedUrl(0).pathname).toBe('/v3/wishlist');
		expect(requestedUrl(1).pathname).toBe('/preferred-printings');
		expect(requestedUrl(1).searchParams.get('filter')).toBe('Searing');
		expect(requestedUrl(2).pathname).toBe('/preferred-printings/LK7Nd');
		expect(list.deck.format).toBe('wishList');
		expect(page.data).toHaveLength(preferredPrintings.data.length);
		expect(page.data[0]?.uniqueCardId).toBe('LK7Nd');
		expect(printing.cardId).toBe('6gveR');
	});

	it('lists the trade binders and searches one binder', async () => {
		const binders = await strictTradeBinders.list();
		const page = await strictTradeBinders.get('binder-1-public', { pageNumber: 1, q: 't:creature' });

		expect(requestedUrl(0).pathname).toBe('/v1/trade-binders');
		expect(requestedUrl(1).pathname).toBe('/v1/trade-binders/binder-1-public/search');
		expect(requestedUrl(1).searchParams.get('q')).toBe('t:creature');
		expect(binders.map(binder => binder.publicId)).toEqual(tradeBinders.map(binder => binder.publicId));
		expect(page.tradeBinder.name).toBe(tradeBinderSearch.tradeBinder.name);
	});

	it('rejects a blank id, an invalid page and an unknown option before sending', async () => {
		const calls = [
			() => api.search({ pageSize: 0 }),
			() => api.search({ extra: true } as never),
			() => api.searchPublic(' '),
			() => strictWishlist.preferredPrinting(' '),
			() => strictWishlist.preferredPrintings({ pageNumber: 0 }),
			() => strictTradeBinders.get(' '),
		];

		const errors = await Promise.all(calls.map(call => captureError(call)));

		expect(errors.filter(error => error instanceof Error)).toHaveLength(calls.length);
		expect(requests).toHaveLength(0);
	});

	it('keeps the authenticated reads behind a session', async () => {
		const errors = await Promise.all([
			captureError(() => anonymous.search()),
			captureError(() => createStrictApi().wishlist.get()),
			captureError(() => createStrictApi().tradeBinders.list()),
		]);

		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);
	});
});

describe('collection read fixtures and schemas', () => {
	it('parses every read payload and rejects a missing required field', () => {
		expect(PublicCollectionSearchSchema.safeParse(collectionSearchPublic).success).toBe(true);
		expect(CollectionSearchSchema.safeParse(without(collectionSearch, 'totals')).success).toBe(true);
		expect(CollectionSearchSchema.safeParse(without(collectionSearch, 'data')).success).toBe(false);
		expect(PreferredPrintingPageSchema.safeParse(preferredPrintings).success).toBe(true);
		expect(PreferredPrintingPageSchema.safeParse(without(preferredPrintings, 'data')).success).toBe(false);
		expect(TradeBinderSchema.safeParse(tradeBinders[0]).success).toBe(true);
		expect(TradeBinderSearchSchema.safeParse(without(tradeBinderSearch, 'data')).success).toBe(false);
		expect(wishlist.deck.format).toBe('wishList');
		expect(preferredPrinting.createdAtUtc).toBeTypeOf('string');
		expect(preferredPrinting.cardId).toBe('6gveR');
	});
});
