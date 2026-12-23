import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP preferred printing write tools', () => {
	it('registers the preferred printing write tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'set_preferred_printing',
				'remove_preferred_printing',
				'clear_preferred_printings',
				'import_preferred_printings_from_collection',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('sets, removes, clears and imports preferred printings', async () => {
		await withMcpClient(
			async client => {
				const calls = await Promise.all([
					callToolJson(client, 'set_preferred_printing', {
						cardId: '6gveR',
						finish: 'foil',
						uniqueCardId: 'LK7Nd',
					}),
					callToolJson(client, 'remove_preferred_printing', { uniqueCardId: 'LK7Nd' }),
					callToolJson(client, 'clear_preferred_printings', {}),
					callToolJson(client, 'import_preferred_printings_from_collection', { clearExisting: true }),
				]);
				for (const result of calls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('guards the tools without a session and validates input', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'set_preferred_printing', {
				cardId: '6gveR',
				finish: 'foil',
				uniqueCardId: 'LK7Nd',
			});
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');

			const invalid = await callToolText(client, 'set_preferred_printing', {
				cardId: '6gveR',
				finish: 'matte',
				uniqueCardId: 'LK7Nd',
			});
			expect(invalid.isError).toBe(true);
		});
	});
});
