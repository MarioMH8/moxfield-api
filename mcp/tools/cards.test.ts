import {
	cardById,
	cardBySet,
	cardDetails,
	cardEditions,
	cardLookup,
	cardNamedFuzzy,
	cardPriceHistory,
	cardRulings,
	cardScan,
	cardSearch,
} from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP public card tools', () => {
	it('registers card lookup, detail, price, ruling, scan and search tools as read-only', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'get_card_by_id',
				'get_card_by_set',
				'get_cheapest_printings',
				'get_card_details',
				'get_card_editions',
				'lookup_card',
				'get_card_by_name_fuzzy',
				'get_card_prices',
				'get_card_rulings',
				'scan_card',
				'search_cards',
			]) {
				expect(byName.get(name)?.annotations?.readOnlyHint).toBe(true);
			}
		});
	});

	it('resolves cards by id, set, exact name, fuzzy name and scan with compact summaries', async () => {
		await withMcpClient(async client => {
			const byId = (await callToolJson(client, 'get_card_by_id', { id: 'LGNXZ' })) as Record<string, unknown>;
			expect(byId['name']).toBe(cardById.card.name);
			expect(byId['artist']).toBeUndefined();

			const full = (await callToolJson(client, 'get_card_by_id', {
				detail: 'full',
				id: 'LGNXZ',
			})) as Record<string, unknown>;
			expect(full['artist']).toBeTypeOf('string');

			const bySet = (await callToolJson(client, 'get_card_by_set', {
				collectorNumber: '221',
				set: 'thb',
			})) as Record<string, unknown>;
			expect(bySet['name']).toBe(cardBySet.card.name);

			const exact = (await callToolJson(client, 'lookup_card', { name: 'Sol Ring' })) as Record<string, unknown>;
			expect(exact['name']).toBe(cardLookup.name);
			expect(exact['artist']).toBeUndefined();

			const fuzzy = (await callToolJson(client, 'get_card_by_name_fuzzy', { fuzzy: 'sol rin' })) as Record<
				string,
				unknown
			>;
			expect(fuzzy['name']).toBe(cardNamedFuzzy.name);

			const scanned = (await callToolJson(client, 'scan_card', { name: 'Sol Ring' })) as {
				card: Record<string, unknown>;
				match: string;
			};
			expect(scanned.match).toBe(cardScan.match);
			expect(scanned.card['name']).toBe(cardScan.card.name);
			expect(scanned.card['artist']).toBeUndefined();
		});
	});

	it('returns details, editions, cheapest printings, prices and rulings', async () => {
		await withMcpClient(async client => {
			const details = (await callToolJson(client, 'get_card_details', { id: 'LGNXZ' })) as {
				card: Record<string, unknown>;
				editions: unknown[];
			};
			expect(details.card['name']).toBe(cardDetails.card.name);
			expect(details.card['artist']).toBeUndefined();
			expect(details.editions).toHaveLength(cardDetails.editions.length);

			const editions = (await callToolJson(client, 'get_card_editions', {
				uniqueCardId: 'LK7Nd',
			})) as unknown[];
			expect(editions).toHaveLength(cardEditions.length);

			const cheapest = (await callToolJson(client, 'get_cheapest_printings', {
				uniqueCardIds: ['EZyKV'],
			})) as Record<string, unknown>;
			expect(cheapest['EZyKV']).toBeDefined();

			const prices = (await callToolJson(client, 'get_card_prices', { id: 'LGNXZ' })) as unknown[];
			expect(prices).toHaveLength(cardPriceHistory.length);

			const rulings = (await callToolJson(client, 'get_card_rulings', {
				uniqueCardId: 'LK7Nd',
			})) as unknown[];
			expect(rulings).toHaveLength(cardRulings.length);
		});
	});

	it('searches cards with compact summaries, full detail and selected fields', async () => {
		await withMcpClient(async client => {
			const search = (await callToolJson(client, 'search_cards', { query: 'sol ring' })) as {
				data: Record<string, unknown>[];
				hasMore: boolean;
				totalCards: number;
			};
			expect(search.hasMore).toBe(cardSearch.hasMore);
			expect(search.totalCards).toBe(cardSearch.totalCards);
			expect(search.data[0]?.['artist']).toBeUndefined();

			const full = (await callToolJson(client, 'search_cards', {
				detail: 'full',
				query: 'sol ring',
			})) as { data: Record<string, unknown>[] };
			expect(full.data[0]?.['artist']).toBeTypeOf('string');

			const picked = (await callToolJson(client, 'search_cards', {
				fields: ['name'],
				query: 'sol ring',
			})) as { data: Record<string, unknown>[] };
			expect(Object.keys(picked.data[0] ?? {})).toEqual(['name']);
		});
	});

	it('maps missing cards and invalid scan input to tool errors', async () => {
		network.use(
			http.get(`${BASE}/v2/cards/named`, () => HttpResponse.json({ error: 'not found' }, { status: 404 }))
		);
		await withMcpClient(async client => {
			const missing = await callToolText(client, 'get_card_by_name_fuzzy', { fuzzy: 'zzzz' });
			expect(missing.isError).toBe(true);
			expect(missing.content).toContain('status 404');

			const invalid = await callToolText(client, 'scan_card', {
				collectorNumber: '221',
				name: 'Sol Ring',
			});
			expect(invalid.isError).toBe(true);
			expect(invalid.content).toContain('set is required');
		});
	});
});
