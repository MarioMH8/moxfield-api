import { tradeBinder } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP trade binder write tools', () => {
	it('registers the trade binder write and search alias tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'create_trade_binder',
				'update_trade_binder',
				'delete_trade_binder',
				'search_trade_binder_cards',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('creates, updates, deletes and searches a trade binder', async () => {
		await withMcpClient(
			async client => {
				const created = (await callToolJson(client, 'create_trade_binder', {
					description: 'Commander staples',
					name: 'Trade binder',
					visibility: 'public',
				})) as Record<string, unknown>;
				expect(created['publicId']).toBe(tradeBinder.publicId);

				const updated = (await callToolJson(client, 'update_trade_binder', {
					id: 'binder-1',
					name: 'Renamed',
					visibility: 'private',
				})) as Record<string, unknown>;
				expect(updated['publicId']).toBe(tradeBinder.publicId);

				const deleted = (await callToolJson(client, 'delete_trade_binder', {
					deleteCards: true,
					id: 'binder-1',
				})) as Record<string, unknown>;
				expect(deleted['success']).toBe(true);

				const searched = (await callToolJson(client, 'search_trade_binder_cards', {
					publicId: 'binder-1-public',
					q: 't:creature',
				})) as { data: Record<string, unknown>[]; tradeBinder: Record<string, unknown> };
				expect(searched.tradeBinder['name']).toBe('Trade binder');
				expect((searched.data[0]?.['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('guards the tools without a session and validates input', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'create_trade_binder', {
				name: 'Binder',
				visibility: 'public',
			});
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');

			const invalid = await callToolText(client, 'create_trade_binder', {
				name: 'Binder',
				visibility: 'hidden',
			});
			expect(invalid.isError).toBe(true);
		});
	});
});
