import { collectionItem } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP collection write tools', () => {
	it('registers the collection write and bulk tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'add_collection_card',
				'update_collection_card',
				'remove_collection_card',
				'clear_collection',
				'bulk_remove_collection',
				'bulk_move_collection_to_trade_binder',
				'bulk_remove_collection_from_trade_binder',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('adds, updates and removes a collection item with compact summaries', async () => {
		await withMcpClient(
			async client => {
				const added = (await callToolJson(client, 'add_collection_card', {
					cardId: '6gveR',
					cardLanguageId: 'LD58x',
					condition: 'nearMint',
					finish: 'foil',
					quantity: 2,
					setPrefPrinting: true,
				})) as Record<string, unknown>;
				expect(added['id']).toBe(collectionItem.id);
				expect(added['isFoil']).toBe(collectionItem.isFoil);
				expect(added['isPrefPrinting']).toBe(false);
				expect(added['rarity']).toBe(collectionItem.card.rarity);
				expect((added['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();

				const updated = (await callToolJson(client, 'update_collection_card', {
					cardId: '6gveR',
					cardLanguageId: 'LD58x',
					condition: 'slightlyPlayed',
					id: 'item-1',
					quantity: 1,
				})) as Record<string, unknown>;
				expect(updated['id']).toBe(collectionItem.id);

				const removed = (await callToolJson(client, 'remove_collection_card', { id: 'item-1' })) as Record<
					string,
					unknown
				>;
				expect(removed['success']).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('clears and runs the bulk mutations', async () => {
		await withMcpClient(
			async client => {
				const calls = await Promise.all([
					callToolJson(client, 'clear_collection', {}),
					callToolJson(client, 'bulk_remove_collection', { collectionCardIds: ['item-1'] }),
					callToolJson(client, 'bulk_move_collection_to_trade_binder', {
						collectionCardIds: ['item-1'],
						tradeBinderId: 'binder-1',
					}),
					callToolJson(client, 'bulk_remove_collection_from_trade_binder', {
						collectionCardIds: ['item-1'],
					}),
				]);
				for (const result of calls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('guards every mutation without a session and validates input', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'add_collection_card', {
				cardId: '6gveR',
				cardLanguageId: 'LD58x',
				quantity: 1,
			});
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');

			const invalid = await callToolText(client, 'add_collection_card', {
				cardId: '6gveR',
				cardLanguageId: 'LD58x',
				condition: 'mintCondition',
				quantity: 1,
			});
			expect(invalid.isError).toBe(true);

			const empty = await callToolText(client, 'bulk_remove_collection', { collectionCardIds: [] });
			expect(empty.isError).toBe(true);
		});

		await withMcpClient(
			async client => {
				const invalid = await callToolText(client, 'add_collection_card', {
					cardId: '6gveR',
					condition: 'mintCondition',
					quantity: 1,
				});
				expect(invalid.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
