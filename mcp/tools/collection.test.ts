import { collectionSearch, collectionSearchPublic, preferredPrintings, tradeBinders } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP collection read tools', () => {
	it('registers the collection, wishlist and trade binder read tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'search_collection',
				'search_public_collection',
				'get_wishlist',
				'list_preferred_printings',
				'get_preferred_printing',
				'list_trade_binders',
				'get_trade_binder',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('searches the private and public collections with compact items', async () => {
		await withMcpClient(
			async client => {
				const privatePage = (await callToolJson(client, 'search_collection', {
					condition: 'nearMint',
					pageNumber: 1,
					q: 't:creature',
				})) as { data: Record<string, unknown>[]; totalOverall: number };
				expect(privatePage.totalOverall).toBe(20);
				expect(privatePage.data).toHaveLength(collectionSearch.data.length);
				expect((privatePage.data[0]?.['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();

				const full = (await callToolJson(client, 'search_collection', { detail: 'full' })) as {
					data: Record<string, unknown>[];
				};
				expect(full.data[0]?.['card']).toBeDefined();

				const publicPage = (await callToolJson(client, 'search_public_collection', {
					publicId: 'collection-1-public',
					q: 'sol ring',
				})) as { data: Record<string, unknown>[]; user: Record<string, unknown> };
				expect(publicPage.data).toHaveLength(collectionSearchPublic.data.length);
				expect(publicPage.user['userName']).toBe('MoxfieldTester');
			},
			createApi({ auth: TEST_AUTH }),
			true
		);

		await withMcpClient(async client => {
			const publicPage = (await callToolJson(client, 'search_public_collection', {
				publicId: 'collection-1-public',
			})) as { data: unknown[] };
			expect(publicPage.data.length).toBeGreaterThan(0);
		});
	});

	it('reads the wish list and preferred printings with compact projections', async () => {
		await withMcpClient(
			async client => {
				const wishlist = (await callToolJson(client, 'get_wishlist', {})) as Record<string, unknown>;
				expect((wishlist['deck'] as Record<string, unknown>)['format']).toBe('wishList');
				expect(wishlist['viewerInfo']).toBeDefined();

				const page = (await callToolJson(client, 'list_preferred_printings', {
					filter: 'Searing',
				})) as { data: Record<string, unknown>[] };
				expect(page.data).toHaveLength(preferredPrintings.data.length);
				expect((page.data[0]?.['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();

				const printing = (await callToolJson(client, 'get_preferred_printing', {
					uniqueCardId: 'LK7Nd',
				})) as Record<string, unknown>;
				expect(printing['cardId']).toBe('6gveR');
				expect(printing['finish']).toBe('nonFoil');
				expect(printing['createdAtUtc']).toBeDefined();
				expect(printing['prices']).toBeUndefined();
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('lists trade binders and reads one binder page', async () => {
		await withMcpClient(
			async client => {
				const binders = (await callToolJson(client, 'list_trade_binders', {})) as Record<string, unknown>[];
				expect(binders).toHaveLength(tradeBinders.length);
				expect(binders[0]?.['publicId']).toBe('binder-1-public');

				const page = (await callToolJson(client, 'get_trade_binder', {
					publicId: 'binder-1-public',
					q: 't:creature',
				})) as { data: Record<string, unknown>[]; tradeBinder: Record<string, unknown> };
				expect(page.tradeBinder['name']).toBe('Trade binder');
				expect((page.data[0]?.['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('guards authenticated tools without a session and maps Moxfield errors', async () => {
		await withMcpClient(async client => {
			const calls = [
				['search_collection', {}],
				['get_wishlist', {}],
				['list_preferred_printings', {}],
				['get_preferred_printing', { uniqueCardId: 'LK7Nd' }],
				['list_trade_binders', {}],
				['get_trade_binder', { publicId: 'binder-1-public' }],
			] as const;
			const denied = await Promise.all(
				calls.map(([name, arguments_]) => callToolText(client, name, { ...arguments_ }))
			);
			for (const response of denied) {
				expect(response.isError).toBe(true);
				expect(response.content).toContain('MOXFIELD_AUTH_FILE');
			}
		});

		network.use(
			http.get(`${BASE}/v1/collections/search`, () =>
				HttpResponse.json({ error: 'rate limited' }, { headers: { 'Retry-After': '0' }, status: 429 })
			),
			http.get(`${BASE}/v1/trade-binders`, () => HttpResponse.json({ error: 'missing' }, { status: 404 }))
		);
		await withMcpClient(
			async client => {
				const limited = await callToolText(client, 'search_collection', {});
				expect(limited.isError).toBe(true);
				expect(limited.content).toContain('status 429');

				const missing = await callToolText(client, 'list_trade_binders', {});
				expect(missing.isError).toBe(true);
				expect(missing.content).toContain('status 404');

				const invalid = await callToolText(client, 'search_collection', { extra: true });
				expect(invalid.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
