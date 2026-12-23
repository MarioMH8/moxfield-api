import type { BoardCardType, default as MoxfieldApi } from '@lib/moxfield-api';
import DeckFoldersOptionsSchema from '@lib/schemas/input/decks/deck-folders-options.schema';
import LibrarySearchOptionsSchema from '@lib/schemas/input/decks/library-search-options.schema';
import VisibilitySchema from '@lib/schemas/output/visibility/visibility.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { internalIdField, projectionFields, publicIdField } from './schemas';

const librarySearchSchema = LibrarySearchOptionsSchema.extend(projectionFields);
const foldersSchema = DeckFoldersOptionsSchema.extend(projectionFields);

const preferenceValueSchema = z.union([z.string(), z.number(), z.boolean()]);
const preferencesRecordSchema = z.record(z.string(), preferenceValueSchema);
const notificationPreferenceSchema = z.object({
	notificationType: z.string(),
	sendBrowserPush: z.boolean(),
	sendDevicePush: z.boolean(),
	sendEmail: z.boolean(),
	subscriptionType: z.string(),
});

class AuthReadTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Bootstrap the signed-in Moxfield account context (profile, preferences, follows, wish list, commander lists). Tokens are never returned.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) => {
				AuthGuard.require(hasAuth, 'get_account_context');

				return Projections.projectAccountContext(await api.account.startup(), input);
			},
			inputSchema: z.object(projectionFields),
			name: 'get_account_context',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the notification delivery preferences of the signed-in Moxfield account.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'get_notification_preferences');

				return await api.account.notificationPreferences();
			},
			inputSchema: z.object({}),
			name: 'get_notification_preferences',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the signed-in account follow map.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'get_user_follows');

				return await api.users.follows();
			},
			inputSchema: z.object({}),
			name: 'get_user_follows',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the users blocked by the signed-in account.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'list_blocked_users');

				return await api.users.blocked();
			},
			inputSchema: z.object({}),
			name: 'list_blocked_users',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the users muted by the signed-in account.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'list_muted_users');

				return await api.users.muted();
			},
			inputSchema: z.object({}),
			name: 'list_muted_users',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of a user followers.',
			handler: async (input: {
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
				userName: string;
			}) => {
				const { userName, ...options } = input;

				return await api.users.followers(userName, options);
			},
			inputSchema: z.object({
				pageNumber: z.number().int().min(1).optional(),
				pageSize: z.number().int().min(1).max(100).optional(),
				userName: z.string().trim().min(1),
			}),
			name: 'list_user_followers',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of the users a user follows.',
			handler: async (input: {
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
				userName: string;
			}) => {
				const { userName, ...options } = input;

				return await api.users.following(userName, options);
			},
			inputSchema: z.object({
				pageNumber: z.number().int().min(1).optional(),
				pageSize: z.number().int().min(1).max(100).optional(),
				userName: z.string().trim().min(1),
			}),
			name: 'list_user_following',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the dashboard feed of the signed-in account.',
			handler: async (input: { allPageSize?: number | undefined; followingPageSize?: number | undefined }) =>
				await api.users.dashboard(input),
			inputSchema: z.object({
				allPageSize: z.number().int().min(1).max(100).optional(),
				followingPageSize: z.number().int().min(1).max(100).optional(),
			}),
			name: 'get_user_dashboard',
		});

		const usernameSchema = z.object({ username: z.string().trim().min(1) });
		const userWrite = (
			name: string,
			description: string,
			guard: string,
			run: (username: string) => Promise<unknown>
		) =>
			ToolRegistrar.register(server, {
				annotations: { destructiveHint: true },
				description,
				handler: async (input: { username: string }) => {
					AuthGuard.require(hasAuth, guard);
					await run(input.username);
				},
				inputSchema: usernameSchema,
				name,
			});
		userWrite('follow_user', 'Follow a Moxfield user.', 'follow_user', username => api.users.follow(username));
		userWrite('unfollow_user', 'Unfollow a Moxfield user.', 'unfollow_user', username =>
			api.users.unfollow(username)
		);
		userWrite('block_user', 'Block a Moxfield user.', 'block_user', username => api.users.block(username));
		userWrite('mute_user', 'Mute a Moxfield user.', 'mute_user', username => api.users.mute(username));
		userWrite('unmute_user', 'Unmute a Moxfield user.', 'unmute_user', username => api.users.unmute(username));
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove a block by its blocked entry id.',
			handler: async (input: { id: string }) => {
				AuthGuard.require(hasAuth, 'unblock_user');
				await api.users.unblock(input.id);
			},
			inputSchema: z.object({ id: z.string().trim().min(1) }),
			name: 'unblock_user',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the signed-in account notifications from social-api.',
			handler: async (input: {
				action?: string | undefined;
				limit?: number | undefined;
				timestamp?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'list_notifications');

				return await api.notifications.list(input);
			},
			inputSchema: z.object({
				action: z.string().optional(),
				limit: z.number().int().min(1).max(100).optional(),
				timestamp: z.string().optional(),
			}),
			name: 'list_notifications',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the unread notification count of the signed-in account.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'get_unread_notifications');

				return await api.notifications.unreadCount();
			},
			inputSchema: z.object({}),
			name: 'get_unread_notifications',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the signed-in home timeline from social-api.',
			handler: async (input: {
				action?: string | undefined;
				limit?: number | undefined;
				timestamp?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'get_timeline');

				return await api.feed.timeline(input);
			},
			inputSchema: z.object({
				action: z.string().optional(),
				limit: z.number().int().min(1).max(100).optional(),
				timestamp: z.string().optional(),
			}),
			name: 'get_timeline',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the post feed of one public deck.',
			handler: async (input: {
				action?: string | undefined;
				limit?: number | undefined;
				publicId: string;
				timestamp?: string | undefined;
			}) => {
				const { publicId, ...options } = input;

				return await api.feed.deck(publicId, options);
			},
			inputSchema: z.object({
				action: z.string().optional(),
				limit: z.number().int().min(1).max(100).optional(),
				publicId: z.string().trim().min(1),
				timestamp: z.string().optional(),
			}),
			name: 'get_deck_feed',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Mark every notification of the signed-in account as read.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'mark_all_notifications_read');
				await api.notifications.markAllRead();
			},
			inputSchema: z.object({}),
			name: 'mark_all_notifications_read',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Replace the signed-in account notification delivery preferences.',
			handler: async (input: { preferences: Parameters<typeof api.notifications.setPreferences>[0] }) => {
				AuthGuard.require(hasAuth, 'set_notification_preferences');
				await api.notifications.setPreferences(input.preferences);
			},
			inputSchema: z.object({
				preferences: z.array(notificationPreferenceSchema),
			}),
			name: 'set_notification_preferences',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Update the signed-in public profile.',
			handler: async (input: {
				displayName?: string | undefined;
				location?: string | undefined;
				preferredPronouns?: string | undefined;
				profile?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'update_profile');
				await api.account.updateProfile(input);
			},
			inputSchema: z.object({
				displayName: z.string().optional(),
				location: z.string().optional(),
				preferredPronouns: z.string().optional(),
				profile: z.string().optional(),
			}),
			name: 'update_profile',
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
			description: 'Set collection visibility.',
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
			description: 'Set the mature-content preference.',
			handler: async (input: { matureContentPref: string }) => {
				AuthGuard.require(hasAuth, 'set_content_preferences');
				await api.account.setContentPreferences(input.matureContentPref);
			},
			inputSchema: z.object({ matureContentPref: z.string().trim().min(1) }),
			name: 'set_content_preferences',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Save the signed-in user view settings.',
			handler: async (input: { settings: Record<string, boolean | number | string> }) => {
				AuthGuard.require(hasAuth, 'set_view_settings');
				await api.account.setViewSettings(input.settings);
			},
			inputSchema: z.object({
				settings: preferencesRecordSchema,
			}),
			name: 'set_view_settings',
		});
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Save user preferences.',
			handler: async (input: { preferences: Record<string, boolean | number | string> }) => {
				AuthGuard.require(hasAuth, 'set_user_preferences');
				await api.account.setUserPreferences(input.preferences);
			},
			inputSchema: z.object({
				preferences: preferencesRecordSchema,
			}),
			name: 'set_user_preferences',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description:
				'Log out the current Moxfield session. This invalidates the stored refresh token; capture a new session before using authenticated tools.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'logout_account');
				await api.account.logout();

				return 'Session closed. The stored refresh token is now invalid; capture a new session from the browser before using authenticated tools.';
			},
			inputSchema: z.object({}),
			name: 'logout_account',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description:
				'Log out every Moxfield session of the account, including other devices. The stored refresh token stops working; capture a new session.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'logout_account_everywhere');
				await api.account.logoutEverywhere();

				return 'Every session was revoked. The stored refresh token is now invalid; capture a new session from the browser before using authenticated tools.';
			},
			inputSchema: z.object({}),
			name: 'logout_account_everywhere',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the bookmark lists that contain one deck by its internal id.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				internalId: string;
			}) => {
				AuthGuard.require(hasAuth, 'get_deck_bookmarks');
				const { detail, fields } = input;
				const page = await api.decks.bookmarks(input.internalId);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectBookmark(value));
			},
			inputSchema: z.object({
				...projectionFields,
				internalId: internalIdField,
			}),
			name: 'get_deck_bookmarks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the signed-in viewer state for one deck (owner, like, pin, bookmark and card maps).',
			handler: async (input: { publicId: string }) => {
				AuthGuard.require(hasAuth, 'get_deck_viewer');

				return await api.decks.viewer(input.publicId);
			},
			inputSchema: z.object({
				publicId: publicIdField,
			}),
			name: 'get_deck_viewer',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Read the bulk edit view of a deck: decklist text per board and editor flags. Moxfield bulk-edit text omits commanders and partners even when mainboard counts include them, so this tool also returns `commanders` and `partners` decklist lines; those keys are not part of `boards` and cannot be passed to save_deck_boards.',
			handler: async (input: { publicId: string }) => {
				AuthGuard.require(hasAuth, 'get_deck_bulk_edit');
				const [bulk, deck] = await Promise.all([
					api.decks.bulkEdit(input.publicId),
					api.deckList.findById(input.publicId),
				]);

				return {
					...bulk,
					commanders: this.boardLines(deck.boards.commanders?.cards),
					partners: this.boardLines(deck.boards.partners?.cards),
				};
			},
			inputSchema: z.object({
				publicId: publicIdField,
			}),
			name: 'get_deck_bulk_edit',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Search the signed-in account liked decks with pagination; returns compact deck summaries.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'search_liked_decks');
				const { detail, fields, ...options } = input;
				const page = await api.decks.searchLiked(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: librarySearchSchema,
			name: 'search_liked_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Search the signed-in account followed decks with pagination; returns compact deck summaries.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'search_followed_decks');
				const { detail, fields, ...options } = input;
				const page = await api.decks.searchFollowed(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: librarySearchSchema,
			name: 'search_followed_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Search the signed-in account decks with pagination; each result includes its folder.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'search_personal_decks');
				const { detail, fields, ...options } = input;
				const page = await api.decks.searchPersonal(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectPersonalDeckItem(value)
				);
			},
			inputSchema: librarySearchSchema,
			name: 'search_personal_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Search the signed-in account bookmarked decks with pagination; returns compact deck summaries.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'search_bookmarked_decks');
				const { detail, fields, ...options } = input;
				const page = await api.decks.searchBookmarked(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: librarySearchSchema,
			name: 'search_bookmarked_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the folders of the signed-in deck library with pagination and an optional name filter.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				filter?: string | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'list_folders');
				const { detail, fields, ...options } = input;
				const page = await api.decks.folders(options);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectFolder(value));
			},
			inputSchema: foldersSchema,
			name: 'list_folders',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'List every deck in the signed-in account including private and unlisted decks, with folders and pinned ids. Each deck has an internal `id` (used by authenticated mutation tools) and a `publicId`/`publicUrl` (used by public deck tools); `pinnedDeckIds` matches `decks[].id`.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) => {
				AuthGuard.require(hasAuth, 'list_my_decks');

				return Projections.projectDeckOverview(await api.decks.list(), input);
			},
			inputSchema: z.object(projectionFields),
			name: 'list_my_decks',
		});
	}

	private static boardLines(cards: Record<string, BoardCardType> | undefined): string[] {
		return Object.values(cards ?? {}).map(entry => `${String(entry.quantity)} ${entry.card.name}`);
	}
}

export default AuthReadTools;
