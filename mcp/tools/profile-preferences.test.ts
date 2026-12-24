import { notificationPreferences } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

const PREFERENCES_URL = `${BASE}/v1/notifications/preferences`;

describe('MCP profile and preference tools', () => {
	it('registers get_notification_preferences', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			expect(tools.map(tool => tool.name)).toContain('get_notification_preferences');
		});
	});

	it('returns the notification preferences', async () => {
		await withMcpClient(
			async client => {
				const result = (await callToolJson(client, 'get_notification_preferences', {})) as unknown[];
				expect(result).toHaveLength(notificationPreferences.length);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('fails with an actionable error without an auth file', async () => {
		await withMcpClient(async client => {
			const result = await callToolText(client, 'get_notification_preferences', {});
			expect(result.isError).toBe(true);
			expect(result.content).toContain('MOXFIELD_AUTH_FILE');
		});
	});

	it('maps 401 and 429 responses to tool errors', async () => {
		network.use(http.get(PREFERENCES_URL, () => new HttpResponse('', { status: 401 })));
		await withMcpClient(
			async client => {
				const unauthorized = await callToolText(client, 'get_notification_preferences', {});
				expect(unauthorized.isError).toBe(true);
				expect(unauthorized.content).toContain('authentication required');
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
		network.use(
			http.get(PREFERENCES_URL, () => new HttpResponse('', { headers: { 'Retry-After': '2' }, status: 429 }))
		);
		await withMcpClient(
			async client => {
				const limited = await callToolText(client, 'get_notification_preferences', {});
				expect(limited.isError).toBe(true);
				expect(limited.content).toContain('rate limit');
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
