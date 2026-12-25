import { curatedDeckDetail, curatedDeckViewer } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, createApi, lastRequest, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

const readTools = [
	'list_curated_decks',
	'list_curated_decks_by_user',
	'get_curated_deck',
	'list_curated_deck_decks',
	'get_curated_deck_viewer',
];
const writeTools = [
	'create_curated_deck',
	'update_curated_deck',
	'delete_curated_deck',
	'add_deck_to_curated_deck',
	'remove_deck_from_curated_deck',
	'like_curated_deck',
	'unlike_curated_deck',
];
const listId = curatedDeckDetail.curatedDeckList.id;

describe('MCP curated list tools', () => {
	it('registers reads as read-only and all tools on the server', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of readTools) {
				expect(byName.get(name)?.annotations?.readOnlyHint).toBe(true);
			}
			for (const name of writeTools) {
				expect(byName.has(name)).toBe(true);
			}
		});
	});

	it('requires a session for every curated list tool', async () => {
		await withMcpClient(async client => {
			const calls = await Promise.all([
				callToolText(client, 'list_curated_decks', {}),
				callToolText(client, 'list_curated_decks_by_user', { username: 'Moxfield' }),
				callToolText(client, 'get_curated_deck', { id: listId }),
				callToolText(client, 'list_curated_deck_decks', { id: listId }),
				callToolText(client, 'get_curated_deck_viewer', { id: listId }),
				callToolText(client, 'create_curated_deck', { name: 'List' }),
				callToolText(client, 'update_curated_deck', { id: listId, name: 'List' }),
				callToolText(client, 'delete_curated_deck', { id: listId }),
				callToolText(client, 'add_deck_to_curated_deck', { deckId: 'deck', id: listId }),
				callToolText(client, 'remove_deck_from_curated_deck', { deckId: 'deck', id: listId }),
				callToolText(client, 'like_curated_deck', { id: listId }),
				callToolText(client, 'unlike_curated_deck', { id: listId }),
			]);
			for (const result of calls) {
				expect(result.isError).toBe(true);
				expect(result.content).toContain('requires a Moxfield session');
			}
		});
	});

	it('reads lists, by-user lists, details, decks and viewer with projections', async () => {
		await withMcpClient(
			async client => {
				const list = (await callToolJson(client, 'list_curated_decks', { pageSize: 5 })) as {
					data: Record<string, unknown>[];
				};
				expect(list.data[0]?.['id']).toBe(listId);
				expect(list.data[0]?.['createdAtUtc']).toBeTypeOf('string');

				const byUser = (await callToolJson(client, 'list_curated_decks_by_user', {
					pageSize: 5,
					sortDirection: 'ascending',
					sortType: 'name',
					username: 'Moxfield',
				})) as { data: Record<string, unknown>[] };
				expect(byUser.data[0]?.['id']).toBe(listId);

				const detail = (await callToolJson(client, 'get_curated_deck', { id: listId })) as {
					decks: { data: { deck: Record<string, unknown> }[] };
					hashtags: string[];
				};
				expect(detail.hashtags).toEqual([]);
				expect(detail.decks.data[0]?.deck['name']).toBeTypeOf('string');
				expect(detail.decks.data[0]?.deck['colorPercentages']).toBeUndefined();

				const full = (await callToolJson(client, 'get_curated_deck', {
					detail: 'full',
					id: listId,
				})) as { decks: { data: { deck: Record<string, unknown> }[] } };
				expect(full.decks.data[0]?.deck['colorPercentages']).toBeDefined();

				const picked = (await callToolJson(client, 'get_curated_deck', {
					fields: ['id', 'name'],
					id: listId,
				})) as Record<string, unknown>;
				expect(Object.keys(picked)).toEqual(['id', 'name']);

				const decks = (await callToolJson(client, 'list_curated_deck_decks', {
					id: listId,
					pageNumber: 1,
					pageSize: 5,
				})) as { data: Record<string, unknown>[] };
				expect(decks.data).toHaveLength(1);
				expect(decks.data[0]?.['deck']).toBeDefined();

				const viewer = await callToolJson(client, 'get_curated_deck_viewer', { id: listId });
				expect(viewer).toEqual(curatedDeckViewer);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('creates, updates, deletes and manages decks and reactions', async () => {
		await withMcpClient(
			async client => {
				const created = await callToolJson(client, 'create_curated_deck', {
					description: 'Ramp',
					name: 'Ramp lists',
					visibility: 'public',
				});
				expect(created).toEqual({ id: listId });
				expect(lastRequest().method).toBe('POST');
				expect(await lastRequest().json()).toEqual({
					description: 'Ramp',
					name: 'Ramp lists',
					visibility: 'public',
				});

				const updated = await callToolJson(client, 'update_curated_deck', {
					description: 'Updated',
					id: listId,
					name: 'Updated list',
				});
				expect(updated).toEqual({ success: true });
				expect(await lastRequest().json()).toEqual({ description: 'Updated', name: 'Updated list' });

				await callToolJson(client, 'add_deck_to_curated_deck', {
					deckId: 'deck-1',
					folder: 'Ramp',
					id: listId,
				});
				expect(await lastRequest().json()).toEqual({ deckId: 'deck-1', folder: 'Ramp' });
				const calls = await Promise.all([
					callToolJson(client, 'remove_deck_from_curated_deck', { deckId: 'deck-1', id: listId }),
					callToolJson(client, 'like_curated_deck', { id: listId }),
					callToolJson(client, 'unlike_curated_deck', { id: listId }),
					callToolJson(client, 'delete_curated_deck', { id: listId }),
				]);
				for (const result of calls) {
					expect(result).toEqual({ success: true });
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('maps Moxfield errors and validation failures to tool errors', async () => {
		network.use(
			http.get(`${BASE}/v1/curated-decks`, () =>
				HttpResponse.json({ error: 'rate limited' }, { headers: { 'Retry-After': '0' }, status: 429 })
			),
			http.get(`${BASE}/v1/curated-decks/missing`, () => HttpResponse.json({ error: 'missing' }, { status: 404 }))
		);
		await withMcpClient(
			async client => {
				const limited = await callToolText(client, 'list_curated_decks', {});
				expect(limited.isError).toBe(true);
				expect(limited.content).toContain('status 429');
				const missing = await callToolText(client, 'get_curated_deck', { id: 'missing' });
				expect(missing.isError).toBe(true);
				expect(missing.content).toContain('status 404');
				const invalid = await callToolText(client, 'get_curated_deck', { id: ' ' });
				expect(invalid.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
