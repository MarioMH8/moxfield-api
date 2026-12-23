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
		await api.add({ cardId: '6gveR', quantity: 1 });

		expect(requestedUrl(0).search).toBe('');
		expect(await lastRequest().json()).toEqual({ cardId: '6gveR', quantity: 1 });
	});

	it('rejects a blank id or an out-of-range quantity without a request', async () => {
		const errors = await Promise.all([
			captureError(() => api.add({ cardId: ' ', quantity: 1 })),
			captureError(() => api.add({ cardId: '6gveR', quantity: 0 })),
			captureError(() => api.add({ cardId: '6gveR', quantity: 100 })),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(RangeError);
		expect(errors[2]).toBeInstanceOf(RangeError);
		expect(requests).toHaveLength(0);
	});

	it('validates options on the strict entrypoint before sending', async () => {
		const errors = await Promise.all([
			captureError(() => strict.add({ cardId: '6gveR', extra: true, quantity: 1 } as never)),
			captureError(() => strict.add({ cardId: '6gveR', condition: 'mintCondition', quantity: 1 } as never)),
		]);

		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session and maps 401', async () => {
		expect(await captureError(() => anonymous.add({ cardId: '6gveR', quantity: 1 }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(requests).toHaveLength(0);

		network.use(http.post(COLLECTION_URL, () => new Response('unauthorized', { status: 401 })));
		expect(await captureError(() => api.add({ cardId: '6gveR', quantity: 1 }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
	});
});

describe('CollectionApi.update', () => {
	it('puts the changed fields, keeps nulls and encodes the id', async () => {
		const clearNotes = JSON.parse('{"notes":null}') as { notes: null | string };
		const updated = await api.update('a/b', {
			...clearNotes,
			condition: 'nearMint',
			purchasePrice: 4,
			quantity: 3,
		});

		expect(requestedUrl(0).pathname).toBe('/v1/collections/a%2Fb');
		expect(lastRequest().method).toBe('PUT');
		expect(await lastRequest().json()).toEqual(
			JSON.parse('{"condition":"nearMint","notes":null,"purchasePrice":4,"quantity":3}')
		);
		expect(updated.id).toBe(collectionItem.id);
	});

	it('rejects an empty update and invalid values before a request', async () => {
		const errors = await Promise.all([
			captureError(() => api.update('item-1', {})),
			captureError(() => api.update(' ', { quantity: 1 })),
			captureError(() => api.update('item-1', { quantity: 0 })),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(TypeError);
		expect(errors[2]).toBeInstanceOf(RangeError);
		expect(requests).toHaveLength(0);
	});

	it('validates the update options on the strict entrypoint', async () => {
		const errors = await Promise.all([
			captureError(() => strict.update('item-1', { extra: true } as never)),
			captureError(() => strict.update('item-1', { purchasePrice: -1 })),
		]);

		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		expect(await captureError(() => anonymous.update('item-1', { quantity: 1 }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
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
