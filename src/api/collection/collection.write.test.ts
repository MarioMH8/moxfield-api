import { collectionItem } from '@test/fixtures';
import network from '@test/setup';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	lastRequest,
	requestedUrl,
	requests,
	TEST_AUTH,
	without,
} from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { CollectionItemType } from '../../schemas/output';
import { CollectionItemSchema } from '../../schemas/output';

const COLLECTION_URL = `${BASE}/v1/collections`;

const api = createApi({ auth: TEST_AUTH }).collection;
const strict = createStrictApi({ auth: TEST_AUTH }).collection;
const anonymous = createApi().collection;

describe('CollectionApi.add', () => {
	it('posts the card fields, the optional query flag and parses the new item', async () => {
		const item: CollectionItemType = await api.add({
			cardId: '6gveR',
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			deckId: 'GoaeQ',
			finish: 'foil',
			game: 'paper',
			isAlter: false,
			isProxy: false,
			notes: 'Signed copy',
			purchasePrice: 2.5,
			quantity: 2,
			setPrefPrinting: true,
			tradeBinderId: 'binder-1',
		});

		expect(requestedUrl(0).pathname).toBe('/v1/collections');
		expect(requestedUrl(0).searchParams.get('setPrefPrinting')).toBe('true');
		expect(lastRequest().method).toBe('POST');
		expect(await lastRequest().json()).toEqual({
			cardId: '6gveR',
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			deckId: 'GoaeQ',
			finish: 'foil',
			game: 'paper',
			isAlter: false,
			isProxy: false,
			notes: 'Signed copy',
			purchasePrice: 2.5,
			quantity: 2,
			tradeBinderId: 'binder-1',
		});
		expect(item.id).toBe(collectionItem.id);
		expect(item.quantity).toBe(2);
	});

	it('omits undefined fields and the query flag when not set', async () => {
		await api.add({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 });

		expect(requestedUrl(0).search).toBe('');
		expect(await lastRequest().json()).toEqual({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 });
	});

	it('rejects a blank id, a blank language or an out-of-range quantity without a request', async () => {
		const errors = await Promise.all([
			captureError(() => api.add({ cardId: ' ', cardLanguageId: 'LD58x', quantity: 1 })),
			captureError(() => api.add({ cardId: '6gveR', cardLanguageId: ' ', quantity: 1 })),
			captureError(() => api.add({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 0 })),
			captureError(() => api.add({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 100 })),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(TypeError);
		expect(errors[2]).toBeInstanceOf(RangeError);
		expect(errors[3]).toBeInstanceOf(RangeError);
		expect(requests).toHaveLength(0);
	});

	it('validates options on the strict entrypoint before sending', async () => {
		const errors = await Promise.all([
			captureError(() =>
				strict.add({ cardId: '6gveR', cardLanguageId: 'LD58x', extra: true, quantity: 1 } as never)
			),
			captureError(() =>
				strict.add({
					cardId: '6gveR',
					cardLanguageId: 'LD58x',
					condition: 'mintCondition',
					quantity: 1,
				} as never)
			),
			captureError(() => strict.add({ cardId: '6gveR', quantity: 1 } as never)),
		]);

		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session and maps 401', async () => {
		expect(
			await captureError(() => anonymous.add({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 }))
		).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);

		network.use(http.post(COLLECTION_URL, () => new Response('unauthorized', { status: 401 })));
		expect(
			await captureError(() => api.add({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 }))
		).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('CollectionApi.update', () => {
	it('puts the required fields, keeps optional fields and nulls, and encodes the id', async () => {
		const clearNotes = JSON.parse('{"notes":null}') as { notes: null | string };
		const updated = await api.update('a/b', {
			...clearNotes,
			cardId: '6gveR',
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			purchasePrice: 4,
			quantity: 3,
		});

		expect(requestedUrl(0).pathname).toBe('/v1/collections/a%2Fb');
		expect(lastRequest().method).toBe('PUT');
		expect(await lastRequest().json()).toEqual(
			JSON.parse(
				'{"cardId":"6gveR","cardLanguageId":"LD58x","condition":"nearMint","notes":null,"purchasePrice":4,"quantity":3}'
			)
		);
		expect(updated.id).toBe(collectionItem.id);
	});

	it('rejects missing required fields and invalid values before a request', async () => {
		const errors = await Promise.all([
			captureError(() => api.update('item-1', {} as never)),
			captureError(() => api.update(' ', { cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 })),
			captureError(() => api.update('item-1', { cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 0 })),
			captureError(() => api.update('item-1', { cardId: ' ', cardLanguageId: 'LD58x', quantity: 1 })),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(TypeError);
		expect(errors[2]).toBeInstanceOf(RangeError);
		expect(errors[3]).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the update options on the strict entrypoint', async () => {
		const errors = await Promise.all([
			captureError(() =>
				strict.update('item-1', { cardId: '6gveR', cardLanguageId: 'LD58x', extra: true, quantity: 1 } as never)
			),
			captureError(() =>
				strict.update('item-1', { cardId: '6gveR', cardLanguageId: 'LD58x', purchasePrice: -1, quantity: 1 })
			),
		]);

		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		expect(
			await captureError(() =>
				anonymous.update('item-1', { cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 })
			)
		).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi bulk operations', () => {
	it('removes many items, moves them to a binder and removes them from a binder', async () => {
		await api.bulkRemove({ collectionCardIds: ['item-1', ' item-2 '] });
		expect(requestedUrl(0).pathname).toBe('/v1/collections/bulk/remove');
		expect(lastRequest().method).toBe('POST');
		expect(await lastRequest().json()).toEqual({ collectionCardIds: ['item-1', 'item-2'] });

		await api.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'], tradeBinderId: 'binder-1' });
		expect(requestedUrl(1).pathname).toBe('/v1/collections/bulk/move-to-trade-binder');
		expect(await lastRequest().json()).toEqual({ collectionCardIds: ['item-1'], tradeBinderId: 'binder-1' });

		await api.bulkRemoveFromTradeBinder({ collectionCardIds: ['item-1'] });
		expect(requestedUrl(2).pathname).toBe('/v1/collections/bulk/remove-from-trade-binder');
		expect(await lastRequest().json()).toEqual({ collectionCardIds: ['item-1'] });
	});

	it('rejects empty id lists, blank ids and blank binder ids before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.bulkRemove({ collectionCardIds: [] })),
			captureError(() => api.bulkRemove({ collectionCardIds: [' '] })),
			captureError(() => api.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'], tradeBinderId: ' ' })),
			captureError(() => api.bulkRemoveFromTradeBinder({ collectionCardIds: [] })),
		]);

		expect(errors.every(error => error instanceof TypeError)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('validates bulk options on the strict entrypoint', async () => {
		const errors = await Promise.all([
			captureError(() => strict.bulkRemove({ collectionCardIds: [] })),
			captureError(() => strict.bulkRemove({ collectionCardIds: ['item-1'], extra: true } as never)),
			captureError(() => strict.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'] } as never)),
		]);

		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('requires a session for every bulk mutation', async () => {
		const errors = await Promise.all([
			captureError(() => anonymous.bulkRemove({ collectionCardIds: ['item-1'] })),
			captureError(() => anonymous.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'], tradeBinderId: 'b' })),
			captureError(() => anonymous.bulkRemoveFromTradeBinder({ collectionCardIds: ['item-1'] })),
		]);

		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.clear', () => {
	it('clears the collection with a DELETE without a body', async () => {
		await api.clear();

		expect(requestedUrl(0).pathname).toBe('/v1/collections');
		expect(lastRequest().method).toBe('DELETE');
	});

	it('requires a session', async () => {
		expect(await captureError(() => anonymous.clear())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.remove', () => {
	it('deletes one item by its encoded collection card id', async () => {
		await api.remove('a/b');

		expect(requestedUrl(0).pathname).toBe('/v1/collections/a%2Fb');
		expect(lastRequest().method).toBe('DELETE');
	});

	it('rejects a blank id without a request and requires a session', async () => {
		expect(await captureError(() => api.remove(' '))).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);

		expect(await captureError(() => anonymous.remove('item-1'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('collection write fixture and schema', () => {
	it('parses the collection item and rejects a missing field', () => {
		expect(CollectionItemSchema.safeParse(collectionItem).success).toBe(true);
		expect(CollectionItemSchema.safeParse(without(collectionItem, 'condition')).success).toBe(false);
		expect(CollectionItemSchema.safeParse(without(collectionItem, 'quantity')).success).toBe(false);
	});
});
