import { leaSet, sets, setsUpcoming } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP public set tools', () => {
	it('registers the set read tools as read-only', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));

			for (const name of ['list_sets', 'list_upcoming_sets', 'get_set']) {
				expect(byName.get(name)?.annotations?.readOnlyHint).toBe(true);
			}
		});
	});

	it('lists sets and upcoming sets with compact summaries, raw detail and selected fields', async () => {
		await withMcpClient(async client => {
			const list = (await callToolJson(client, 'list_sets', {})) as Record<string, unknown>[];
			expect(list).toHaveLength(sets.length);
			expect(list[0]?.['abbreviation']).toBe('yecl');
			expect(list[0]?.['releasedAt']).toBeTypeOf('string');
			expect(list[0]?.['imageSequence']).toBeUndefined();
			expect(list[0]?.['lastUpdatedAtUtc']).toBeUndefined();

			const full = (await callToolJson(client, 'list_sets', { detail: 'full' })) as Record<string, unknown>[];
			expect(full[0]?.['imageSequence']).toBeTypeOf('number');
			expect(full[0]?.['lastUpdatedAtUtc']).toBeTypeOf('string');

			const picked = (await callToolJson(client, 'list_sets', {
				fields: ['name', 'abbreviation'],
			})) as Record<string, unknown>[];
			expect(Object.keys(picked[0] ?? {})).toEqual(['name', 'abbreviation']);

			const upcoming = (await callToolJson(client, 'list_upcoming_sets', {})) as Record<string, unknown>[];
			expect(upcoming).toHaveLength(setsUpcoming.length);
			expect(upcoming[0]?.['abbreviation']).toBe(setsUpcoming[0]?.abbreviation);
			expect(upcoming[0]?.['imageSequence']).toBeUndefined();
		});
	});

	it('reads one set and its cards with compact cards, field selection and full detail', async () => {
		await withMcpClient(async client => {
			const result = (await callToolJson(client, 'get_set', { code: 'lea' })) as {
				cards: Record<string, unknown>[];
				set: Record<string, unknown>;
			};
			expect(result.set['abbreviation']).toBe('lea');
			expect(result.set['imageSequence']).toBeUndefined();
			expect(result.cards).toHaveLength(leaSet.cards.length);
			expect(result.cards[0]?.['name']).toBe(leaSet.cards[0]?.name);
			expect(result.cards[0]?.['artist']).toBeUndefined();
			expect(result.cards[0]?.['card_faces']).toBeUndefined();

			const picked = (await callToolJson(client, 'get_set', {
				code: 'lea',
				fields: ['name', 'id'],
			})) as { cards: Record<string, unknown>[] };
			expect(Object.keys(picked.cards[0] ?? {})).toEqual(['name', 'id']);

			const full = (await callToolJson(client, 'get_set', {
				code: 'lea',
				detail: 'full',
			})) as { cards: Record<string, unknown>[]; set: Record<string, unknown> };
			expect(full.set['imageSequence']).toBeTypeOf('number');
			expect(full.cards[0]?.['artist']).toBeTypeOf('string');
		});
	});

	it('maps Moxfield errors and input validation to tool errors', async () => {
		network.use(
			http.get(`${BASE}/sets`, () => HttpResponse.json({ error: 'unauthorized' }, { status: 401 })),
			http.get(`${BASE}/sets/missing`, () => HttpResponse.json({ error: 'missing' }, { status: 404 })),
			http.get(`${BASE}/sets/upcoming`, () =>
				HttpResponse.json({ error: 'rate limited' }, { headers: { 'Retry-After': '0' }, status: 429 })
			)
		);
		await withMcpClient(async client => {
			const unauthorized = await callToolText(client, 'list_sets', {});
			expect(unauthorized.isError).toBe(true);
			expect(unauthorized.content).toContain('status 401');

			const missing = await callToolText(client, 'get_set', { code: 'missing' });
			expect(missing.isError).toBe(true);
			expect(missing.content).toContain('status 404');

			const limited = await callToolText(client, 'list_upcoming_sets', {});
			expect(limited.isError).toBe(true);
			expect(limited.content).toContain('status 429');

			const invalid = await callToolText(client, 'get_set', { code: ' ' });
			expect(invalid.isError).toBe(true);
		});
	});
});
