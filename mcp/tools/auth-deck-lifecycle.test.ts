import { Buffer } from 'node:buffer';

import { cardTagNames, deckBracket, deckCloned, deckImported, deckUpdateResult } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, DECK_REF, PUBLIC_ID, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

const VIEW_SETTINGS = {
	collectionStyle: 'arena',
	foilMode: 'animated',
	groupBy: 'type',
	ignoreAuthorOverrides: false,
	sortBy: 'name',
	useMana: true,
	usePrice: false,
	useSet: false,
	viewMode: 'table',
};

describe('MCP authenticated deck lifecycle tools', () => {
	it('registers lifecycle and configuration tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'create_deck',
				'clone_deck',
				'import_deck_text',
				'import_deck_file',
				'set_deck_primer',
				'set_deck_bracket',
				'set_card_tags',
				'delete_deck',
				'update_deck',
				'set_deck_visibility',
				'save_deck_boards',
				'set_deck_view_settings',
				'reset_deck_view_settings',
				'set_my_deck_view_settings',
				'reset_my_deck_view_settings',
			]) {
				expect(byName.has(name)).toBe(true);
			}
			expect(byName.get('delete_deck')?.annotations?.destructiveHint).toBe(true);
		});
	});

	it('creates, clones and imports decks with compact deck summaries', async () => {
		await withMcpClient(
			async client => {
				const created = (await callToolJson(client, 'create_deck', {
					format: 'commander',
					name: 'New Deck',
					visibility: 'public',
				})) as { deck: Record<string, unknown>; isSuccessful: boolean };
				expect(created.isSuccessful).toBe(true);
				expect(created.deck['description']).toBeUndefined();
				expect(created.deck['publicId']).toBeTypeOf('string');

				const cloned = (await callToolJson(client, 'clone_deck', {
					name: 'Clone',
					publicId: PUBLIC_ID,
				})) as Record<string, unknown>;
				expect(cloned).toEqual(deckCloned);

				const imported = (await callToolJson(client, 'import_deck_text', {
					importText: '1 Island',
					internalId: DECK_REF.id,
				})) as { deck: Record<string, unknown> };
				expect(imported.deck['publicId']).toBe(deckImported.publicId);
				expect(imported.deck['boards']).toBeDefined();

				const uploaded = (await callToolJson(client, 'import_deck_file', {
					contentBase64: Buffer.from('1 Island\n').toString('base64'),
					filename: 'deck.txt',
					internalId: DECK_REF.id,
				})) as { deck: Record<string, unknown> };
				expect(uploaded.deck['publicId']).toBe(deckImported.publicId);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('updates metadata, bracket, primer, tags and visibility', async () => {
		await withMcpClient(
			async client => {
				const updated = (await callToolJson(client, 'update_deck', {
					deck: DECK_REF,
					description: '',
					format: 'commander',
					name: 'Updated',
					visibility: 'private',
				})) as Record<string, unknown>;
				expect(updated).toMatchObject({
					bracket: deckUpdateResult.bracket,
					exportId: deckUpdateResult.exportId,
				});

				const bracket = (await callToolJson(client, 'set_deck_bracket', {
					deck: DECK_REF,
					userBracket: 2,
				})) as Record<string, unknown>;
				expect(bracket).toEqual(deckBracket);

				const primer = (await callToolJson(client, 'set_deck_primer', {
					content: '',
					deck: DECK_REF,
				})) as Record<string, unknown>;
				expect(primer['success']).toBe(true);

				const tags = await callToolJson(client, 'set_card_tags', {
					cardId: 'card-id',
					deck: DECK_REF,
					tags: ['#tag'],
				});
				expect(tags).toEqual(cardTagNames);

				const visibility = (await callToolJson(client, 'set_deck_visibility', {
					deck: DECK_REF,
					visibility: 'private',
				})) as Record<string, unknown>;
				expect(visibility['success']).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('saves boards, view settings and deletes decks', async () => {
		await withMcpClient(
			async client => {
				const saved = (await callToolJson(client, 'save_deck_boards', {
					boards: { mainboard: '1 Island\n' },
					deck: DECK_REF,
				})) as { deck: Record<string, unknown> };
				expect(saved.deck['publicId']).toBe(PUBLIC_ID);
				expect(saved.deck['description']).toBeUndefined();

				const viewCalls = await Promise.all([
					callToolJson(client, 'set_deck_view_settings', { deck: DECK_REF, ...VIEW_SETTINGS }),
					callToolJson(client, 'reset_deck_view_settings', { deck: DECK_REF }),
					callToolJson(client, 'set_my_deck_view_settings', { deck: DECK_REF, ...VIEW_SETTINGS }),
					callToolJson(client, 'reset_my_deck_view_settings', { deck: DECK_REF }),
				]);
				for (const result of viewCalls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}

				const preview = (await callToolJson(client, 'delete_deck', {
					dryRun: true,
					internalId: 'deck-01',
				})) as { deck: Record<string, unknown>; dryRun: boolean; success: boolean };
				expect(preview.dryRun).toBe(true);
				expect(preview.success).toBe(true);
				expect(preview.deck['id']).toBe('deck-01');
				expect(preview.deck['name']).toBe('Deck 01');

				const deleted = (await callToolJson(client, 'delete_deck', { internalId: 'deck-01' })) as Record<
					string,
					unknown
				>;
				expect(deleted).toEqual({ deleted: 'deck-01', name: 'Deck 01', success: true });
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('rejects public ids, public URLs and ids outside the library without deleting', async () => {
		await withMcpClient(
			async client => {
				const byPublicId = await callToolText(client, 'delete_deck', { internalId: 'deck-01-public' });
				expect(byPublicId.isError).toBe(true);
				expect(byPublicId.content).toContain('expects the internal deck id (deck-01)');
				expect(byPublicId.content).toContain('not the publicId');

				const byUrl = await callToolText(client, 'delete_deck', {
					internalId: 'https://moxfield.com/decks/deck-01-public',
				});
				expect(byUrl.isError).toBe(true);
				expect(byUrl.content).toContain('expects the internal deck id (deck-01)');

				const missing = await callToolText(client, 'delete_deck', { internalId: 'missing-deck' });
				expect(missing.isError).toBe(true);
				expect(missing.content).toContain('was not found in the signed-in library');

				expect(requests.some(request => request.method === 'DELETE')).toBe(false);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('rejects invalid base64 files and missing sessions', async () => {
		await withMcpClient(
			async client => {
				const invalid = await callToolText(client, 'import_deck_file', {
					contentBase64: '***',
					filename: 'deck.txt',
					internalId: DECK_REF.id,
				});
				expect(invalid.isError).toBe(true);
				expect(invalid.content).toContain('base64');
			},
			createApi({ auth: TEST_AUTH }),
			true
		);

		await withMcpClient(async client => {
			const denied = await callToolText(client, 'delete_deck', { internalId: DECK_REF.id });
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');
		});
	});
});
