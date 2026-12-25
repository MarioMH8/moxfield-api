import type { default as MoxfieldApi } from '@lib/moxfield-api';
import ProfileUpdateOptionsSchema from '@lib/schemas/input/account/profile-update-options.schema';
import AccountViewSettingsSchema from '@lib/schemas/output/account-view-settings/account-view-settings.schema';
import VisibilitySchema from '@lib/schemas/output/visibility/visibility.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Base64File from './base64-file';
import ToolRegistrar from './register';

const imageUploadSchema = z.object({
	contentBase64: z.string().min(1).describe('Base64 content of the image file.'),
	filename: z.string().trim().min(1).describe('Filename for the uploaded image, for example avatar.png.'),
});
const preferenceValueSchema = z.union([z.string(), z.number(), z.boolean()]);
const preferencesRecordSchema = z
	.record(z.string(), preferenceValueSchema)
	.refine(value => Object.keys(value).length > 0, { message: 'must have at least one preference' });

class ProfileWriteTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Update the signed-in public profile.',
			handler: async (input: Parameters<typeof api.account.updateProfile>[0]) => {
				AuthGuard.require(hasAuth, 'update_profile');
				await api.account.updateProfile(input);
			},
			inputSchema: ProfileUpdateOptionsSchema,
			name: 'update_profile',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Upload a base64-encoded profile avatar image (multipart).',
			handler: async (input: { contentBase64: string; filename: string }) => {
				AuthGuard.require(hasAuth, 'set_profile_image');
				await api.account.setProfileImage(Base64File.decode(input.contentBase64, input.filename, 'image/png'));
			},
			inputSchema: imageUploadSchema,
			name: 'set_profile_image',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete the signed-in profile avatar image.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'delete_profile_image');
				await api.account.deleteProfileImage();
			},
			inputSchema: z.object({}),
			name: 'delete_profile_image',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Upload a base64-encoded profile banner image (multipart).',
			handler: async (input: { contentBase64: string; filename: string }) => {
				AuthGuard.require(hasAuth, 'set_profile_banner');
				await api.account.setBanner(Base64File.decode(input.contentBase64, input.filename, 'image/png'));
			},
			inputSchema: imageUploadSchema,
			name: 'set_profile_banner',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete the signed-in profile banner image.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'delete_profile_banner');
				await api.account.deleteBanner();
			},
			inputSchema: z.object({}),
			name: 'delete_profile_banner',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Set the date of birth of the signed-in account.',
			handler: async (input: { dateOfBirth: string }) => {
				AuthGuard.require(hasAuth, 'set_date_of_birth');
				await api.account.setDateOfBirth(input.dateOfBirth);
			},
			inputSchema: z.object({ dateOfBirth: z.string().trim().min(1) }),
			name: 'set_date_of_birth',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Set the collection visibility of the signed-in account.',
			handler: async (input: {
				collectionVisibility: Parameters<typeof api.account.setCollectionVisibility>[0];
			}) => {
				AuthGuard.require(hasAuth, 'set_collection_visibility');
				await api.account.setCollectionVisibility(input.collectionVisibility);
			},
			inputSchema: z.object({ collectionVisibility: VisibilitySchema }),
			name: 'set_collection_visibility',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Set the mature-content preference of the signed-in account.',
			handler: async (input: { matureContentPref: string }) => {
				AuthGuard.require(hasAuth, 'set_content_preferences');
				await api.account.setContentPreferences(input.matureContentPref);
			},
			inputSchema: z.object({ matureContentPref: z.string().trim().min(1) }),
			name: 'set_content_preferences',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Save the signed-in deck view settings.',
			handler: async (input: { settings: Parameters<typeof api.account.setViewSettings>[0] }) => {
				AuthGuard.require(hasAuth, 'set_view_settings');
				await api.account.setViewSettings(input.settings);
			},
			inputSchema: z.object({ settings: AccountViewSettingsSchema }),
			name: 'set_view_settings',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Save one or more per-user preferences of the signed-in account.',
			handler: async (input: { preferences: Record<string, boolean | number | string> }) => {
				AuthGuard.require(hasAuth, 'set_user_preferences');
				await api.account.setUserPreferences(input.preferences);
			},
			inputSchema: z.object({ preferences: preferencesRecordSchema }),
			name: 'set_user_preferences',
		});
	}
}

export default ProfileWriteTools;
