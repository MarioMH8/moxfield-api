import { collectionItem } from '@test/fixtures';
import {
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

import { UnauthenticatedMoxfieldError } from '../../error';
import { CollectionItemSchema } from '../../schemas/output';

const strict = createStrictApi({ auth: TEST_AUTH }).collection;
const anonymous = createApi().collection;

/*
 * The collection write surface on `moxfield-api/strict`: every mutation runs
 * against the fixture, the guards reject invalid input before a request and
 * the authenticated calls stay behind a session.
 */
describe('collection write coverage on the strict entrypoint', () => {
	it('adds, edits and removes one collection item', async () => {
		const added = await strict.add({
			cardId: '6gveR',
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			finish: 'foil',
			quantity: 2,
			setPrefPrinting: true,
		});
		expect(requestedUrl(0).pathname).toBe('/v1/collections');
		expect(requestedUrl(0).searchParams.get('setPrefPrinting')).toBe('true');
		expect(lastRequest().method).toBe('POST');
		expect(added.id).toBe(collectionItem.id);

		const updated = await strict.update('item-1', {
			cardId: '6gveR',
			cardLanguageId: 'LD58x',
			condition: 'slightlyPlayed',
			quantity: 1,
		});
		expect(requestedUrl(1).pathname).toBe('/v1/collections/item-1');
		expect(lastRequest().method).toBe('PUT');
		expect(updated.id).toBe(collectionItem.id);

		await strict.remove('item-1');
		expect(requestedUrl(2).pathname).toBe('/v1/collections/item-1');
		expect(lastRequest().method).toBe('DELETE');
	});

	it('clears the collection and runs every bulk mutation', async () => {
		await strict.clear();
		expect(requestedUrl(0).pathname).toBe('/v1/collections');
		expect(lastRequest().method).toBe('DELETE');

		await strict.bulkRemove({ collectionCardIds: ['item-1', 'item-2'] });
		expect(requestedUrl(1).pathname).toBe('/v1/collections/bulk/remove');
		expect(await lastRequest().json()).toEqual({ collectionCardIds: ['item-1', 'item-2'] });

		await strict.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'], tradeBinderId: 'binder-1' });
		expect(requestedUrl(2).pathname).toBe('/v1/collections/bulk/move-to-trade-binder');
		expect(await lastRequest().json()).toEqual({ collectionCardIds: ['item-1'], tradeBinderId: 'binder-1' });

		await strict.bulkRemoveFromTradeBinder({ collectionCardIds: ['item-1'] });
		expect(requestedUrl(3).pathname).toBe('/v1/collections/bulk/remove-from-trade-binder');
	});

	it('rejects invalid input before sending a request', async () => {
		const calls = [
			() => strict.add({ cardId: ' ', cardLanguageId: 'LD58x', quantity: 1 }),
			() => strict.add({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 0 }),
			() => strict.add({ cardId: '6gveR', cardLanguageId: 'LD58x', extra: true, quantity: 1 } as never),
			() => strict.add({ cardId: '6gveR', condition: 'mintCondition', quantity: 1 } as never),
			() => strict.update('item-1', {} as never),
			() => strict.update(' ', { cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 }),
			() => strict.update('item-1', { cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 100 }),
			() => strict.update('item-1', { cardId: '6gveR', cardLanguageId: 'LD58x', purchasePrice: -1, quantity: 1 }),
			() => strict.remove(' '),
			() => strict.bulkRemove({ collectionCardIds: [] }),
			() => strict.bulkRemove({ collectionCardIds: [' '] }),
			() => strict.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'], tradeBinderId: ' ' }),
		];

		const errors = await Promise.all(calls.map(call => captureError(call)));

		expect(errors.filter(error => error instanceof Error)).toHaveLength(calls.length);
		expect(requests).toHaveLength(0);
	});

	it('keeps every authenticated mutation behind a session', async () => {
		const errors = await Promise.all([
			captureError(() => anonymous.add({ cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 })),
			captureError(() => anonymous.update('item-1', { cardId: '6gveR', cardLanguageId: 'LD58x', quantity: 1 })),
			captureError(() => anonymous.remove('item-1')),
			captureError(() => anonymous.clear()),
			captureError(() => anonymous.bulkRemove({ collectionCardIds: ['item-1'] })),
			captureError(() => anonymous.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'], tradeBinderId: 'b' })),
			captureError(() => anonymous.bulkRemoveFromTradeBinder({ collectionCardIds: ['item-1'] })),
		]);

		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);
	});
});

describe('collection write fixture and schema', () => {
	it('parses the collection item and rejects a missing or mistyped field', () => {
		expect(CollectionItemSchema.safeParse(collectionItem).success).toBe(true);
		expect(CollectionItemSchema.safeParse(without(collectionItem, 'card')).success).toBe(false);
		expect(CollectionItemSchema.safeParse({ ...collectionItem, condition: 'mintCondition' }).success).toBe(false);
	});
});
