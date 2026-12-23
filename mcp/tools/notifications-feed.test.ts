import { feedPage, notificationPage, unreadCount } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP notification and feed tools', () => {
	it('registers the notification and feed tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'list_notifications',
				'get_unread_notification_count',
				'get_timeline',
				'get_deck_feed',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('calls the notification and feed tools', async () => {
		await withMcpClient(
			async client => {
				const page = (await callToolJson(client, 'list_notifications', { limit: 5 })) as {
					data: { id: string }[];
					unreadCount: number;
				};
				expect(page.data.map(item => item.id)).toEqual(notificationPage.data.map(item => item.id));
				expect(page.unreadCount).toBe(notificationPage.unreadCount);
				expect(await callToolJson(client, 'get_unread_notification_count', {})).toEqual(unreadCount);
				const timeline = (await callToolJson(client, 'get_timeline', { limit: 5 })) as {
					feed: { id: string }[];
				};
				const deckFeed = (await callToolJson(client, 'get_deck_feed', {
					publicId: 'oEWXWHM5eEGMmopExLWRCA',
				})) as { feed: { id: string }[] };
				expect(timeline.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
				expect(deckFeed.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('fails authenticated tools without an auth file', async () => {
		await withMcpClient(async client => {
			const result = await callToolText(client, 'list_notifications', {});
			expect(result.isError).toBe(true);
			expect(result.content).toContain('MOXFIELD_AUTH_FILE');
		});
	});
});
