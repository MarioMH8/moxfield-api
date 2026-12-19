import { deckExportText, deckFilter, deckSearchPage1 } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, COMMENT_ID, PUBLIC_ID, recordRequest, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP public deck and hub tools', () => {
	it('registers the public deck, search and hub tools as read-only', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'get_deck',
				'export_deck',
				'get_deck_comments',
				'get_comment_replies',
				'get_deck_history',
				'filter_deck_cards',
				'get_deck_primer',
				'search_decks',
				'search_decks_top',
				'list_hubs',
			]) {
				expect(byName.get(name)?.annotations?.readOnlyHint).toBe(true);
			}
		});
	});

	it('returns compact deck summaries, raw detail and selected fields', async () => {
		await withMcpClient(async client => {
			const summary = (await callToolJson(client, 'get_deck', { idOrUrl: PUBLIC_ID })) as Record<string, unknown>;
			expect(summary).toMatchObject({
				id: 'GoaeQ',
				publicId: PUBLIC_ID,
				version: 1,
			});
			expect(summary['boards']).toBeDefined();
			expect(summary['description']).toBeUndefined();

			const full = (await callToolJson(client, 'get_deck', { detail: 'full', idOrUrl: PUBLIC_ID })) as Record<
				string,
				unknown
			>;
			expect(full['description']).toBeTypeOf('string');
			expect(full['boards']).toBeDefined();

			const picked = (await callToolJson(client, 'get_deck', {
				fields: ['id', 'name'],
				idOrUrl: PUBLIC_ID,
			})) as Record<string, unknown>;
			expect(Object.keys(picked).toSorted((a, b) => a.localeCompare(b))).toEqual(['id', 'name']);
		});
	});

	it('exports a deck as verbatim text', async () => {
		await withMcpClient(async client => {
			const response = await callToolText(client, 'export_deck', { format: 'plaintext', idOrUrl: PUBLIC_ID });
			expect(response.isError).toBe(false);
			expect(response.content).toBe(deckExportText);
		});
	});

	it('returns compact comments, replies, history and primer', async () => {
		await withMcpClient(async client => {
			const comments = (await callToolJson(client, 'get_deck_comments', { idOrUrl: PUBLIC_ID })) as {
				data: Record<string, unknown>[];
			};
			expect(comments.data[0]).toMatchObject({ id: COMMENT_ID });
			expect(comments.data[0]?.['text']).toBeTypeOf('string');
			expect(comments.data[0]?.['author']).toBeDefined();

			const replies = (await callToolJson(client, 'get_comment_replies', { commentId: COMMENT_ID })) as {
				data: unknown[];
			};
			expect(replies.data.length).toBeGreaterThan(0);

			const history = (await callToolJson(client, 'get_deck_history', { idOrUrl: PUBLIC_ID })) as {
				data: Record<string, unknown>[];
			};
			expect(history.data[0]?.['card']).toMatchObject({ name: 'Tinybones, Bauble Burglar' });
			expect((history.data[0]?.['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();

			const primer = (await callToolJson(client, 'get_deck_primer', { idOrUrl: PUBLIC_ID })) as Record<
				string,
				unknown
			>;
			expect(primer['content']).toBeTypeOf('string');
			expect(primer['content']).toContain('Introduction');
		});
	});

	it('filters deck cards and projects search results and hubs', async () => {
		network.use(
			http.get(`${BASE}/v2/decks/search-sfw`, ({ request }) => {
				recordRequest(request);

				return HttpResponse.json(deckSearchPage1);
			})
		);
		await withMcpClient(async client => {
			const ids = await callToolJson(client, 'filter_deck_cards', { idOrUrl: PUBLIC_ID, query: 't:creature' });
			expect(ids).toEqual(deckFilter);

			const search = (await callToolJson(client, 'search_decks', {
				deckName: 'izzet',
				pageSize: 2,
			})) as { data: Record<string, unknown>[]; totalResults: number };
			expect(typeof search.data[0]?.['name']).toBe('string');
			expect(typeof search.data[0]?.['publicId']).toBe('string');
			expect(search.data[0]?.['colorPercentages']).toBeUndefined();
			expect(new URL(requests.at(-1)?.url ?? 'https://x').searchParams.get('deckName')).toBe('izzet');

			const top = (await callToolJson(client, 'search_decks_top', { limit: 2, pageSize: 2, q: 'izzet' })) as {
				data: unknown[];
			};
			expect(top.data.length).toBeGreaterThan(0);

			const hubs = (await callToolJson(client, 'list_hubs', { pageSize: 2 })) as {
				data: Record<string, unknown>[];
			};
			expect(typeof hubs.data[0]?.['id']).toBe('number');
			expect(typeof hubs.data[0]?.['name']).toBe('string');
		});
	});

	it('maps Moxfield errors to tool errors', async () => {
		network.use(
			http.get(`${BASE}/v3/decks/all/${PUBLIC_ID}`, () =>
				HttpResponse.json({ error: 'not found' }, { status: 404 })
			)
		);
		await withMcpClient(async client => {
			const response = await callToolText(client, 'get_deck', { idOrUrl: PUBLIC_ID });
			expect(response.isError).toBe(true);
			expect(response.content).toContain('status 404');
		});
	});
});
