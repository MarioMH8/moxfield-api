import { author, deckAuthorRequests, deckFolder } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, DECK_REF, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP authenticated organization and co-author tools', () => {
	it('registers organization and co-author tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'pin_deck',
				'unpin_deck',
				'reorder_pinned_decks',
				'bookmark_deck',
				'unbookmark_deck',
				'create_folder',
				'update_folder',
				'delete_folder',
				'add_deck_to_folder',
				'remove_deck_from_folder',
				'list_author_requests',
				'request_deck_author',
				'accept_author_request',
				'reject_author_request',
				'remove_deck_author',
				'allow_deck_editing',
			]) {
				expect(byName.has(name)).toBe(true);
			}
			expect(byName.get('delete_folder')?.annotations?.destructiveHint).toBe(true);
			expect(byName.get('reject_author_request')?.annotations?.destructiveHint).toBe(true);
			expect(byName.get('remove_deck_author')?.annotations?.destructiveHint).toBe(true);
		});
	});

	it('pins, bookmarks and reorders decks', async () => {
		await withMcpClient(
			async client => {
				const calls = await Promise.all([
					callToolJson(client, 'pin_deck', { internalId: DECK_REF.id }),
					callToolJson(client, 'unpin_deck', { internalId: DECK_REF.id }),
					callToolJson(client, 'reorder_pinned_decks', { deckIds: [DECK_REF.id] }),
					callToolJson(client, 'bookmark_deck', { internalId: DECK_REF.id }),
					callToolJson(client, 'unbookmark_deck', { internalId: DECK_REF.id }),
				]);
				for (const result of calls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('manages folders and deck membership', async () => {
		await withMcpClient(
			async client => {
				const created = (await callToolJson(client, 'create_folder', { name: 'Commander/Precons' })) as Record<
					string,
					unknown
				>;
				expect(created).toMatchObject({ id: deckFolder.id, name: deckFolder.name });

				const updated = (await callToolJson(client, 'update_folder', {
					folderId: deckFolder.id,
					name: 'Modern',
				})) as Record<string, unknown>;
				expect(updated['name']).toBeTypeOf('string');

				const calls = await Promise.all([
					callToolJson(client, 'delete_folder', { folderId: deckFolder.id }),
					callToolJson(client, 'add_deck_to_folder', { deckId: DECK_REF.id, folderId: deckFolder.id }),
					callToolJson(client, 'remove_deck_from_folder', { deckId: DECK_REF.id, folderId: deckFolder.id }),
				]);
				for (const result of calls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('lists and manages co-author requests', async () => {
		await withMcpClient(
			async client => {
				const requests = (await callToolJson(client, 'list_author_requests', {})) as {
					deck: Record<string, unknown>;
					user: Record<string, unknown>;
				}[];
				expect(requests).toHaveLength(deckAuthorRequests.length);
				expect(requests[0]?.deck['description']).toBeUndefined();
				expect(requests[0]?.user['userName']).toBe(author.userName);

				const invited = (await callToolJson(client, 'request_deck_author', {
					deck: DECK_REF,
					username: author.userName,
				})) as Record<string, unknown>;
				expect(invited['userName']).toBe(author.userName);

				const calls = await Promise.all([
					callToolJson(client, 'accept_author_request', { internalId: DECK_REF.id }),
					callToolJson(client, 'reject_author_request', { internalId: DECK_REF.id }),
					callToolJson(client, 'remove_deck_author', { deck: DECK_REF, username: author.userName }),
					callToolJson(client, 'allow_deck_editing', { deck: DECK_REF }),
				]);
				for (const result of calls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('rejects organization tools without a session', async () => {
		await withMcpClient(async client => {
			const response = await callToolText(client, 'pin_deck', { internalId: DECK_REF.id });
			expect(response.isError).toBe(true);
			expect(response.content).toContain('MOXFIELD_AUTH_FILE');
		});
	});
});
