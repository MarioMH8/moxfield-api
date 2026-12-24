import { userFollow } from '@test/fixtures';
import { callToolText, withMcpClient } from '@test/mcp';
import { captureError, createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP user relation write tools', () => {
	it('registers follow, unfollow, block, unblock, mute and unmute tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'follow_user',
				'unfollow_user',
				'block_user',
				'unblock_user',
				'mute_user',
				'unmute_user',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('calls the relation write tools and returns ok', async () => {
		const api = createApi({ auth: TEST_AUTH });
		const users = api.users;
		const calls = await Promise.all([
			users.follow('MarioMH'),
			users.unfollow('MarioMH'),
			users.block('MarioMH'),
			users.unblock('kylx0'),
			users.mute('MarioMH'),
			users.unmute('MarioMH'),
		]);
		expect(calls[0]).toEqual(userFollow);

		await withMcpClient(
			async client => {
				const responses = await Promise.all([
					callToolText(client, 'follow_user', { username: 'MarioMH' }),
					callToolText(client, 'unfollow_user', { username: 'MarioMH' }),
					callToolText(client, 'block_user', { username: 'MarioMH' }),
					callToolText(client, 'unblock_user', { id: 'kylx0' }),
					callToolText(client, 'mute_user', { username: 'MarioMH' }),
					callToolText(client, 'unmute_user', { username: 'MarioMH' }),
				]);
				for (const response of responses) {
					expect(response.isError).toBe(false);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('requires the auth file and rejects blank parameters', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'follow_user', { username: 'MarioMH' });
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');
		});

		const api = createApi({ auth: TEST_AUTH });
		expect(await captureError(() => api.users.follow(' '))).toBeInstanceOf(TypeError);
	});
});
