import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, createApi, lastRequest, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP package write tools', () => {
	it('requires authentication before creating or mutating packages', async () => {
		await withMcpClient(async client => {
			const calls = await Promise.all([
				callToolText(client, 'create_package', { name: 'Ramp', visibility: 'public' }),
				callToolText(client, 'apply_package', { deckPublicId: 'deck', publicId: 'pkg' }),
				callToolText(client, 'pin_package', { packageId: 'pkg' }),
				callToolText(client, 'unpin_package', { packageId: 'pkg' }),
				callToolText(client, 'reorder_pinned_packages', { packageIds: ['pkg'] }),
			]);
			for (const result of calls) {
				expect(result.isError).toBe(true);
				expect(result.content).toContain('requires a Moxfield session');
			}
		});
	});

	it('creates, applies, pins, unpins and reorders packages', async () => {
		await withMcpClient(
			async client => {
				const created = await callToolJson(client, 'create_package', {
					description: 'Ramp',
					mainboard: '1 Sol Ring',
					name: 'Ramp package',
					visibility: 'public',
				});
				expect(created).toEqual({ success: true });
				expect(lastRequest().method).toBe('POST');
				expect(await lastRequest().json()).toEqual({
					description: 'Ramp',
					mainboard: '1 Sol Ring',
					name: 'Ramp package',
					visibility: 'public',
				});

				const applied = await callToolJson(client, 'apply_package', {
					deckPublicId: 'deck-1',
					publicId: 'pkg-1',
				});
				expect(applied).toEqual({ success: true });

				await callToolJson(client, 'pin_package', { packageId: 'pkg-1' });
				await callToolJson(client, 'unpin_package', { packageId: 'pkg-1' });
				const reordered = await callToolJson(client, 'reorder_pinned_packages', {
					packageIds: ['pkg-2', 'pkg-1'],
				});
				expect(reordered).toEqual({ success: true });
				expect(await lastRequest().json()).toEqual({ packageIds: ['pkg-2', 'pkg-1'] });
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('maps API errors and validation failures to tool errors', async () => {
		network.use(
			http.post(`${BASE}/v2/packages`, () => HttpResponse.json({ error: 'unauthorized' }, { status: 401 }))
		);
		await withMcpClient(
			async client => {
				const unauthorized = await callToolText(client, 'create_package', {
					name: 'Ramp',
					visibility: 'public',
				});
				expect(unauthorized.isError).toBe(true);
				expect(unauthorized.content).toContain('status 401');

				const invalid = await callToolText(client, 'create_package', { name: '', visibility: 'public' });
				expect(invalid.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
