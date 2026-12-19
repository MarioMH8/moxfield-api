import { accountContext, bookmarks, deckCardAdd, deckList } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, createApi, DECK_REF, PUBLIC_ID, TEST_AUTH, USER_ID } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP authenticated read tools', () => {
	it('registers the account and library read tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'get_account_context',
				'logout_account',
				'logout_account_everywhere',
				'get_deck_bookmarks',
				'get_deck_viewer',
				'get_deck_bulk_edit',
				'search_liked_decks',
				'search_followed_decks',
				'search_personal_decks',
				'search_bookmarked_decks',
				'list_folders',
				'list_my_decks',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('bootstraps the account context without leaking tokens and keeps rotation wired', async () => {
		const rotated: string[] = [];
		const api = createApi({
			auth: {
				onRefresh: token => {
					rotated.push(token);
				},
				refreshToken: 'refresh',
				userId: USER_ID,
			},
		});
		await withMcpClient(
			async client => {
				const summary = (await callToolJson(client, 'get_account_context', {})) as Record<string, unknown>;
				expect(summary['userName']).toBe(accountContext.refresh.user_name);
				expect(summary['access_token']).toBeUndefined();

				const full = (await callToolJson(client, 'get_account_context', { detail: 'full' })) as Record<
					string,
					unknown
				>;
				const refresh = full['refresh'] as Record<string, unknown>;
				expect(refresh['access_token']).toBeUndefined();
				expect(refresh['refresh_token']).toBeUndefined();
				expect(refresh['nolt_token']).toBeUndefined();
				expect(refresh['user_name']).toBe(accountContext.refresh.user_name);
				expect(rotated).toEqual([accountContext.refresh.refresh_token]);
			},
			api,
			true
		);
	});

	it('returns compact library, bookmark, folder and viewer data', async () => {
		await withMcpClient(
			async client => {
				const bookmarksResult = (await callToolJson(client, 'get_deck_bookmarks', {
					internalId: DECK_REF.id,
				})) as { data: Record<string, unknown>[] };
				expect(bookmarksResult.data[0]).toMatchObject({
					id: bookmarks.data[0]?.id,
					name: bookmarks.data[0]?.name,
				});
				expect(bookmarksResult.data[0]?.['createdByUser']).toBeUndefined();

				const viewer = (await callToolJson(client, 'get_deck_viewer', { publicId: PUBLIC_ID })) as Record<
					string,
					unknown
				>;
				expect(viewer['isOwner']).toBe(true);

				const bulk = (await callToolJson(client, 'get_deck_bulk_edit', { publicId: PUBLIC_ID })) as Record<
					string,
					unknown
				>;
				expect((bulk['boards'] as Record<string, string>)['mainboard']).toContain('Island');
				expect(bulk['commanders']).toEqual([]);
				expect(bulk['partners']).toEqual([]);

				const folders = (await callToolJson(client, 'list_folders', { filter: 'Comm' })) as {
					data: Record<string, unknown>[];
				};
				expect(folders.data[0]?.['name']).toBe('Commander');

				const liked = (await callToolJson(client, 'search_liked_decks', { pageSize: 2 })) as {
					data: Record<string, unknown>[];
				};
				expect(liked.data.length).toBeGreaterThan(0);
				expect(liked.data[0]?.['colorPercentages']).toBeUndefined();

				const personal = (await callToolJson(client, 'search_personal_decks', { pageSize: 2 })) as {
					data: Record<string, unknown>[];
				};
				expect(personal.data.some(deck => deck['folder'] !== undefined)).toBe(true);

				const overview = (await callToolJson(client, 'list_my_decks', {})) as {
					decks: Record<string, unknown>[];
					pinnedDeckIds: string[];
				};
				expect(overview.decks.length).toBeGreaterThan(0);
				expect(overview.decks.some(deck => deck['folder'] !== undefined)).toBe(true);
				expect(Array.isArray(overview.pinnedDeckIds)).toBe(true);

				const followed = (await callToolJson(client, 'search_followed_decks', {})) as {
					data: unknown[];
				};
				const bookmarkedSearch = (await callToolJson(client, 'search_bookmarked_decks', {})) as {
					data: unknown[];
				};
				expect(Array.isArray(followed.data)).toBe(true);
				expect(Array.isArray(bookmarkedSearch.data)).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('adds commander and partner lines to the bulk edit view without changing boards', async () => {
		const commander = {
			...deckCardAdd.card,
			boardType: 'commanders',
			card: { ...deckCardAdd.card.card, name: 'Thrasios, Triton Hero' },
		};
		const partner = {
			...deckCardAdd.card,
			boardType: 'partners',
			card: { ...deckCardAdd.card.card, id: 'partner-card', name: 'Rograkh, Son of Rohgahh' },
		};
		network.use(
			http.get(`${BASE}/v3/decks/all/${PUBLIC_ID}`, () =>
				HttpResponse.json({
					...deckList,
					boards: {
						commanders: { cards: { commander }, count: 1 },
						partners: { cards: { partner }, count: 1 },
					},
				})
			)
		);
		await withMcpClient(
			async client => {
				const bulk = (await callToolJson(client, 'get_deck_bulk_edit', { publicId: PUBLIC_ID })) as Record<
					string,
					unknown
				>;
				expect(bulk['commanders']).toEqual(['1 Thrasios, Triton Hero']);
				expect(bulk['partners']).toEqual(['1 Rograkh, Son of Rohgahh']);
				expect(Object.keys(bulk['boards'] as Record<string, string>)).not.toContain('commanders');
				expect(Object.keys(bulk['boards'] as Record<string, string>)).not.toContain('partners');
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('logs out with an explicit invalidation warning', async () => {
		await withMcpClient(
			async client => {
				const response = await callToolText(client, 'logout_account', {});
				expect(response.isError).toBe(false);
				expect(response.content).toContain('refresh token is now invalid');

				const everywhere = await callToolText(client, 'logout_account_everywhere', {});
				expect(everywhere.isError).toBe(false);
				expect(everywhere.content).toContain('Every session was revoked');
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('fails authenticated tools without a session while public tools still work', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'get_deck_viewer', { publicId: PUBLIC_ID });
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('authentication required');
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');

			const publicDeck = await callToolJson(client, 'get_deck', { idOrUrl: PUBLIC_ID });
			expect(publicDeck).toBeDefined();
		});
	});

	it('maps Moxfield rejections to tool errors', async () => {
		network.use(
			http.get(`${BASE}/v2/decks/all/${PUBLIC_ID}/viewer`, () =>
				HttpResponse.json({ error: 'unauthorized' }, { status: 401 })
			)
		);
		await withMcpClient(
			async client => {
				const response = await callToolText(client, 'get_deck_viewer', { publicId: PUBLIC_ID });
				expect(response.isError).toBe(true);
				expect(response.content).toContain('authentication required');
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
