import { userBlocked, userDashboard, userFollowers, userFollowing, userFollows, userMuted } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP user relation tools', () => {
	it('registers the relation read tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'list_following_users',
				'list_blocked_users',
				'list_muted_users',
				'list_user_followers',
				'list_user_following',
				'get_user_dashboard',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('reads follows, blocked, muted, follower pages and the dashboard', async () => {
		await withMcpClient(
			async client => {
				expect(await callToolJson(client, 'list_following_users', {})).toEqual(userFollows);
				const blocked = (await callToolJson(client, 'list_blocked_users', {})) as { id: string }[];
				const muted = (await callToolJson(client, 'list_muted_users', {})) as { id: string }[];
				expect(blocked.map(entry => entry.id)).toEqual(userBlocked.map(entry => entry.id));
				expect(muted.map(entry => entry.id)).toEqual(userMuted.map(entry => entry.id));

				const followers = await callToolJson(client, 'list_user_followers', {
					pageNumber: 1,
					pageSize: 2,
					userName: 'MarioMH',
				});
				const following = await callToolJson(client, 'list_user_following', {
					pageNumber: 1,
					pageSize: 2,
					userName: 'MarioMH',
				});
				expect(followers).toEqual(userFollowers);
				expect(following).toEqual(userFollowing);

				const dashboard = (await callToolJson(client, 'get_user_dashboard', {
					allPageSize: 1,
					followingPageSize: 1,
				})) as { followingDecks: { totalResults: number } };
				expect(dashboard.followingDecks.totalResults).toBe(userDashboard.followingDecks.totalResults);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('fails authenticated relation tools without an auth file', async () => {
		await withMcpClient(async client => {
			const result = await callToolText(client, 'list_blocked_users', {});
			expect(result.isError).toBe(true);
			expect(result.content).toContain('MOXFIELD_AUTH_FILE');
		});
	});
});
