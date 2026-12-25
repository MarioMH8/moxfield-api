import { notificationPreferences } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP notification write tools', () => {
	it('registers mark_all_notifications_read and set_notification_preferences', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			expect(names).toContain('mark_all_notifications_read');
			expect(names).toContain('set_notification_preferences');
			expect(names).toContain('list_notifications');
			expect(names).toContain('get_unread_notifications_count');
		});
	});

	it('calls the notification write tools', async () => {
		await withMcpClient(
			async client => {
				const marked = await callToolText(client, 'mark_all_notifications_read', {});
				expect(marked.isError).toBe(false);
				const saved = await callToolText(client, 'set_notification_preferences', {
					preferences: notificationPreferences,
				});
				expect(saved.isError).toBe(false);
				const page = (await callToolJson(client, 'list_notifications', { limit: 5 })) as { data: unknown[] };
				expect(page.data.length).toBeGreaterThan(0);
				const unread = (await callToolJson(client, 'get_unread_notifications_count', {})) as {
					unreadCount: number;
				};
				expect(unread.unreadCount).toBeGreaterThanOrEqual(0);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('requires the auth file and validates preferences', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'mark_all_notifications_read', {});
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');
		});
		await withMcpClient(
			async client => {
				const invalid = await callToolText(client, 'set_notification_preferences', {
					preferences: [{ notificationType: 'x' }],
				});
				expect(invalid.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
