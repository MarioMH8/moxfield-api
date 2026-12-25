import { cardTagRenameResult, cardTags, deckComment, likeCount, recentTagsCards, recentTagsDeck } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { COMMENT_ID, createApi, PUBLIC_ID, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP authenticated social, comments and tags tools', () => {
	it('registers social, comment and tag tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'like_deck',
				'unlike_deck',
				'add_deck_comment',
				'edit_comment',
				'delete_comment',
				'reply_to_comment',
				'like_comment',
				'unlike_comment',
				'list_card_tags',
				'update_card_tag',
				'delete_card_tag',
				'rename_card_tags',
				'delete_all_card_tags',
				'delete_global_card_tags',
				'delete_deck_card_tags',
				'recent_card_tags',
				'recent_deck_tags',
			]) {
				expect(byName.has(name)).toBe(true);
			}
			expect(byName.get('delete_card_tag')?.annotations?.destructiveHint).toBe(true);
			expect(byName.get('delete_all_card_tags')?.annotations?.destructiveHint).toBe(true);
			expect(byName.get('delete_global_card_tags')?.annotations?.destructiveHint).toBe(true);
			expect(byName.get('delete_deck_card_tags')?.annotations?.destructiveHint).toBe(true);
		});
	});

	it('likes and comments on decks and comments', async () => {
		await withMcpClient(
			async client => {
				const liked = (await callToolJson(client, 'like_deck', { publicId: PUBLIC_ID })) as Record<
					string,
					unknown
				>;
				expect(liked['likeCount']).toBe(likeCount.likeCount);

				const unlikedDeck = (await callToolJson(client, 'unlike_deck', { publicId: PUBLIC_ID })) as Record<
					string,
					unknown
				>;
				expect(unlikedDeck['likeCount']).toBe(likeCount.likeCount);

				const added = (await callToolJson(client, 'add_deck_comment', {
					publicId: PUBLIC_ID,
					text: 'Nice deck',
				})) as Record<string, unknown>;
				expect(added['id']).toBe(deckComment.id);
				expect(added['createdByUser']).toBeUndefined();

				const edited = (await callToolJson(client, 'edit_comment', {
					commentId: COMMENT_ID,
					text: 'Updated',
				})) as Record<string, unknown>;
				expect(edited['success']).toBe(true);

				const replied = (await callToolJson(client, 'reply_to_comment', {
					commentId: COMMENT_ID,
					text: 'Reply',
				})) as Record<string, unknown>;
				expect(replied['id']).toBe(deckComment.id);

				const deleted = (await callToolJson(client, 'delete_comment', {
					commentId: COMMENT_ID,
					remove: true,
				})) as Record<string, unknown>;
				expect(deleted['success']).toBe(true);

				const likes = await Promise.all([
					callToolJson(client, 'like_comment', { commentId: COMMENT_ID }),
					callToolJson(client, 'unlike_comment', { commentId: COMMENT_ID }),
				]);
				for (const result of likes) {
					expect((result as Record<string, unknown>)['likeCount']).toBe(likeCount.likeCount);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('lists and mutates card tags with compact projections and destructive hints', async () => {
		await withMcpClient(
			async client => {
				const page = (await callToolJson(client, 'list_card_tags', {})) as {
					data: Record<string, unknown>[];
				};
				expect(page.data[0]?.['name']).toBe(cardTags.data[0]?.name);
				expect((page.data[0]?.['card'] as Record<string, unknown>)['artist']).toBeUndefined();

				const full = (await callToolJson(client, 'list_card_tags', { detail: 'full' })) as {
					data: { card: Record<string, unknown> }[];
				};
				expect(full.data[0]?.card['artist']).toBeTypeOf('string');

				const updated = (await callToolJson(client, 'update_card_tag', {
					id: cardTags.data[0]?.id,
					name: 'updated',
				})) as Record<string, unknown>;
				expect(updated['success']).toBe(true);

				const deleted = (await callToolJson(client, 'delete_card_tag', {
					id: cardTags.data[0]?.id,
				})) as { data: unknown[] };
				expect(deleted.data.length).toBeGreaterThan(0);

				const renamed = await callToolJson(client, 'rename_card_tags', {
					newName: 'new',
					oldName: 'old',
				});
				expect(renamed).toEqual(cardTagRenameResult);

				const calls = await Promise.all([
					callToolJson(client, 'delete_all_card_tags', {}),
					callToolJson(client, 'delete_global_card_tags', {}),
					callToolJson(client, 'delete_deck_card_tags', { internalId: 'GoaeQ' }),
				]);
				for (const result of calls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}

				const recent = (await callToolJson(client, 'recent_card_tags', {})) as { data: string[] };
				expect(recent.data).toEqual(recentTagsCards.data);

				const recentDeck = (await callToolJson(client, 'recent_deck_tags', {
					internalId: 'GoaeQ',
				})) as { data: string[] };
				expect(recentDeck.data).toEqual(recentTagsDeck.data);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('rejects social and tag tools without a session', async () => {
		await withMcpClient(async client => {
			const response = await callToolText(client, 'like_deck', { publicId: PUBLIC_ID });
			expect(response.isError).toBe(true);
			expect(response.content).toContain('MOXFIELD_AUTH_FILE');
		});
	});
});
