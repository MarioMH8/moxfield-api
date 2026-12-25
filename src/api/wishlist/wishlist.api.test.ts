import { preferredPrinting, preferredPrintings, wishlist } from '@test/fixtures';
import { BASE, captureError, createApi, requestedUrl, requests, TEST_AUTH, without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { AccountWishListType, PreferredPrintingPageType, PreferredPrintingType } from '../../schemas/output';
import { AccountWishListSchema, PreferredPrintingPageSchema, PreferredPrintingSchema } from '../../schemas/output';

const WISHLIST_URL = `${BASE}/v3/wishlist`;
const PRINTINGS_URL = `${BASE}/preferred-printings`;

const api = createApi({ auth: TEST_AUTH }).wishlist;
const anonymous = createApi().wishlist;

describe('WishlistApi.get', () => {
	it('reads the wish list deck and the viewer state', async () => {
		const answer: AccountWishListType = await api.get();

		expect(requestedUrl(0).href).toBe(WISHLIST_URL);
		expect(answer.deck.format).toBe('wishList');
		expect(answer.deck.name).toBe('Wish List');
		expect(answer.viewerInfo.isOwner).toBe(true);
		expect(answer.deck.createdAtUtc).toBeInstanceOf(Date);
	});

	it('sends the session headers', async () => {
		await api.get();

		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
		expect(requests.at(0)?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => anonymous.get());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('WishlistApi.preferredPrintings', () => {
	it('builds the expected URL and parses the page', async () => {
		const page: PreferredPrintingPageType = await api.preferredPrintings({
			filter: 'Searing',
			pageNumber: 2,
			pageSize: 10,
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/preferred-printings');
		expect(url.searchParams.get('filter')).toBe('Searing');
		expect(url.searchParams.get('pageNumber')).toBe('2');
		expect(url.searchParams.get('pageSize')).toBe('10');
		expect(page.totalResults).toBe(2);
		expect(page.data).toHaveLength(2);
	});

	it('does not send the parameters that were not provided', async () => {
		await api.preferredPrintings();

		expect(requestedUrl(0).href).toBe(PRINTINGS_URL);
	});

	it('rejects an invalid page size without making a request', async () => {
		const error = await captureError(() => api.preferredPrintings({ pageSize: 0 }));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => anonymous.preferredPrintings());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('WishlistApi.preferredPrinting', () => {
	it('reads the preferred printing of one card', async () => {
		const printing: PreferredPrintingType = await api.preferredPrinting('LK7Nd');

		expect(requestedUrl(0).pathname).toBe('/preferred-printings/LK7Nd');
		expect(printing.uniqueCardId).toBe('LK7Nd');
		expect(printing.cardId).toBe('6gveR');
		expect(printing.finish).toBe('nonFoil');
		expect(printing.createdAtUtc).toBeInstanceOf(Date);
		expect(printing.card.name).toBe('Searing Soloist');
	});

	it('encodes the id once and rejects a blank one', async () => {
		await api.preferredPrinting('a/b');

		expect(requestedUrl(0).pathname).toBe('/preferred-printings/a%2Fb');

		const error = await captureError(() => api.preferredPrinting(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(1);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => anonymous.preferredPrinting('LK7Nd'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('preferred printing schemas', () => {
	it('parses the recorded wish list answer with the account schema', () => {
		expect(AccountWishListSchema.safeParse(wishlist).success).toBe(true);
	});

	it('parses the recorded fixtures', () => {
		expect(PreferredPrintingPageSchema.safeParse(preferredPrintings).success).toBe(true);
		expect(PreferredPrintingSchema.safeParse(preferredPrintings.data[0]).success).toBe(true);
	});

	it('rejects a page or an entry missing a required field', () => {
		expect(PreferredPrintingPageSchema.safeParse(without(preferredPrintings, 'totalPages')).success).toBe(false);

		const entry = preferredPrintings.data[0];
		expect(PreferredPrintingSchema.safeParse(without(entry, 'card')).success).toBe(false);
		expect(PreferredPrintingSchema.safeParse(without(entry, 'uniqueCardId')).success).toBe(false);
	});

	it('rejects a finish Moxfield does not use', () => {
		const entry = preferredPrintings.data[0];

		expect(PreferredPrintingSchema.safeParse({ ...entry, finish: 'matte' }).success).toBe(false);
	});

	it('parses the single preferred printing entry', () => {
		expect(preferredPrinting.finish).toBe('nonFoil');
		expect(preferredPrinting.createdAtUtc).toBeTypeOf('string');
		expect(PreferredPrintingSchema.safeParse(without(preferredPrinting, 'cardId')).success).toBe(false);
	});
});
