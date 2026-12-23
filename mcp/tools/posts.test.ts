import { feedPage, linkMetadata, post } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP post tools', () => {
	it('registers every post tool', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'create_post',
				'get_post',
				'list_post_replies',
				'like_post',
				'unlike_post',
				'repost_post',
				'unrepost_post',
				'delete_post',
				'get_post_metadata',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('calls the post tools with shared input schemas', async () => {
		await withMcpClient(
			async client => {
				const created = (await callToolJson(client, 'create_post', {
					mentions: ['mario'],
					text: 'Hello Moxfield',
				})) as { id: string };
				expect(created.id).toBe(post.id);
				expect(((await callToolJson(client, 'get_post', { id: post.id })) as { id: string }).id).toBe(post.id);
				const replies = (await callToolJson(client, 'list_post_replies', { id: post.id, limit: 2 })) as {
					feed: { id: string }[];
				};
				expect(replies.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
				expect(await callToolJson(client, 'get_post_metadata', { url: 'https://example.com' })).toEqual(
					linkMetadata
				);
				const responses = await Promise.all(
					['like_post', 'unlike_post', 'repost_post', 'unrepost_post', 'delete_post'].map(name =>
						callToolText(client, name, { id: post.id })
					)
				);
				for (const response of responses) {
					expect(response.isError).toBe(false);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('requires the auth file for mutations and validates input', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'create_post', { text: 'x' });
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');
		});
		await withMcpClient(
			async client => {
				const invalid = await callToolText(client, 'create_post', { text: ' ' });
				expect(invalid.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
