import { tournamentDetail, tournaments } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP tournament tools', () => {
	it('registers the tournament reads as read-only', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));

			for (const name of ['list_tournaments', 'get_tournament']) {
				expect(byName.get(name)?.annotations?.readOnlyHint).toBe(true);
			}
		});
	});

	it('lists tournaments with compact summaries, fields and full detail', async () => {
		await withMcpClient(async client => {
			const page = (await callToolJson(client, 'list_tournaments', {
				format: 'modern',
				minPlayers: 4,
				pageNumber: 1,
				pageSize: 2,
			})) as { data: Record<string, unknown>[]; totalResults: number };
			expect(page.totalResults).toBe(tournaments.totalResults);
			expect(page.data[0]?.['name']).toBe(tournaments.data[0]?.name);
			expect(page.data[0]?.['when']).toBeTypeOf('string');

			const picked = (await callToolJson(client, 'list_tournaments', {
				fields: ['id', 'name'],
			})) as { data: Record<string, unknown>[] };
			expect(Object.keys(picked.data[0] ?? {})).toEqual(['id', 'name']);

			const full = (await callToolJson(client, 'list_tournaments', {
				detail: 'full',
			})) as { data: Record<string, unknown>[] };
			expect(full.data[0]?.['createdAtUtc']).toBeTypeOf('string');
		});
	});

	it('reads one tournament with compact decks and raw detail', async () => {
		await withMcpClient(async client => {
			const detail = (await callToolJson(client, 'get_tournament', {
				id: tournamentDetail.id,
			})) as { decks: { deck?: null | Record<string, unknown>; playerName: string }[] };
			expect(detail.decks).toHaveLength(tournamentDetail.decks.length);
			expect(detail.decks[0]?.playerName).toBe(tournamentDetail.decks[0]?.playerName);
			expect(detail.decks[0]?.deck?.['name']).toBe(tournamentDetail.decks[0]?.deck?.name);
			expect(detail.decks[0]?.deck?.['colorPercentages']).toBeUndefined();
			expect(detail.decks[1]?.deck).toBeUndefined();

			const full = (await callToolJson(client, 'get_tournament', {
				detail: 'full',
				id: tournamentDetail.id,
			})) as { decks: { deck?: null | Record<string, unknown> }[] };
			expect(full.decks[0]?.deck?.['colorPercentages']).toBeDefined();
		});
	});

	it('maps Moxfield errors and input validation to tool errors', async () => {
		network.use(
			http.get(`${BASE}/tournaments`, () => HttpResponse.json({ error: 'unauthorized' }, { status: 401 })),
			http.get(`${BASE}/tournaments/missing`, () => HttpResponse.json({ error: 'missing' }, { status: 404 }))
		);
		await withMcpClient(async client => {
			const unauthorized = await callToolText(client, 'list_tournaments', {});
			expect(unauthorized.isError).toBe(true);
			expect(unauthorized.content).toContain('status 401');

			const missing = await callToolText(client, 'get_tournament', { id: 'missing' });
			expect(missing.isError).toBe(true);
			expect(missing.content).toContain('status 404');

			const invalid = await callToolText(client, 'get_tournament', { id: ' ' });
			expect(invalid.isError).toBe(true);
		});
	});
});
