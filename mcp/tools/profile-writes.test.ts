import { callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

const IMAGE_BASE64 = 'aW1hZ2U=';

describe('MCP profile write tools', () => {
	it('registers every profile write tool', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const names = tools.map(tool => tool.name);
			for (const name of [
				'update_profile',
				'set_profile_image',
				'delete_profile_image',
				'set_profile_banner',
				'delete_profile_banner',
				'set_date_of_birth',
				'set_collection_visibility',
				'set_content_preferences',
				'set_view_settings',
				'set_user_preferences',
			]) {
				expect(names).toContain(name);
			}
		});
	});

	it('calls every profile write tool', async () => {
		await withMcpClient(
			async client => {
				const calls = await Promise.all([
					callToolText(client, 'update_profile', { displayName: 'Tester', profile: 'Hello' }),
					callToolText(client, 'set_profile_image', { contentBase64: IMAGE_BASE64, filename: 'avatar.png' }),
					callToolText(client, 'delete_profile_image', {}),
					callToolText(client, 'set_profile_banner', { contentBase64: IMAGE_BASE64, filename: 'banner.png' }),
					callToolText(client, 'delete_profile_banner', {}),
					callToolText(client, 'set_date_of_birth', { dateOfBirth: '1990-01-01' }),
					callToolText(client, 'set_collection_visibility', { collectionVisibility: 'public' }),
					callToolText(client, 'set_content_preferences', { matureContentPref: 'mature' }),
					callToolText(client, 'set_view_settings', { settings: { isDarkModeEnabled: true } }),
					callToolText(client, 'set_user_preferences', { preferences: { collectionStyle: 'visual' } }),
				]);
				for (const response of calls) {
					expect(response.isError).toBe(false);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('requires the auth file and validates inputs', async () => {
		await withMcpClient(async client => {
			const denied = await callToolText(client, 'update_profile', { displayName: 'x' });
			expect(denied.isError).toBe(true);
			expect(denied.content).toContain('MOXFIELD_AUTH_FILE');
		});
		await withMcpClient(
			async client => {
				const invalidImage = await callToolText(client, 'set_profile_image', {
					contentBase64: 'not-base64!',
					filename: 'avatar.png',
				});
				expect(invalidImage.isError).toBe(true);
				const emptyPreferences = await callToolText(client, 'set_user_preferences', { preferences: {} });
				expect(emptyPreferences.isError).toBe(true);
				const invalidView = await callToolText(client, 'set_view_settings', { settings: { bogus: true } });
				expect(invalidView.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
