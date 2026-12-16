import type { AuthorType, default as MoxfieldApi } from '@lib/moxfield-api';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { deckReferenceSchema, projectionFields } from './schemas';

const internalIdField = z.string().trim().min(1).describe('Internal deck id from list_my_decks.');
const folderIdField = z.string().trim().min(1).describe('Folder id from list_folders.');
const deckIdField = z.string().trim().min(1).describe('Internal deck id.');
const usernameField = z.string().trim().min(1).describe('Moxfield user name.');
const deckIdString = z.string().trim().min(1);
const deckIdsSchema = z.array(deckIdString).describe('Internal deck ids in pinned order.');

class AuthDeckOrgTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			description: 'Pin one deck in the signed-in library by internal id.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'pin_deck');
				await api.decks.pin(input.internalId);

				return { success: true };
			},
			inputSchema: z.object({ internalId: internalIdField }),
			name: 'pin_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Unpin one deck in the signed-in library by internal id.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'unpin_deck');
				await api.decks.unpin(input.internalId);

				return { success: true };
			},
			inputSchema: z.object({ internalId: internalIdField }),
			name: 'unpin_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Rewrite the order of the pinned decks using internal deck ids.',
			handler: async (input: { deckIds: string[] }) => {
				AuthGuard.require(hasAuth, 'reorder_pinned_decks');
				await api.decks.reorderPins(input.deckIds);

				return { success: true };
			},
			inputSchema: z.object({
				deckIds: deckIdsSchema,
			}),
			name: 'reorder_pinned_decks',
		});

		ToolRegistrar.register(server, {
			description: 'Bookmark one deck by internal id.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'bookmark_deck');
				await api.decks.bookmark(input.internalId);

				return { success: true };
			},
			inputSchema: z.object({ internalId: internalIdField }),
			name: 'bookmark_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove the bookmark from one deck by internal id.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'unbookmark_deck');
				await api.decks.unbookmark(input.internalId);

				return { success: true };
			},
			inputSchema: z.object({ internalId: internalIdField }),
			name: 'unbookmark_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Create a library folder; nested folders use a slash path such as Commander/Precons.',
			handler: async (input: { name: string }) => {
				AuthGuard.require(hasAuth, 'create_folder');

				return Projections.projectFolder(await api.decks.createFolder(input.name));
			},
			inputSchema: z.object({
				name: z.string().trim().min(1).describe('Folder path; nested folders use slash separators.'),
			}),
			name: 'create_folder',
		});

		ToolRegistrar.register(server, {
			description: 'Rename or move a library folder.',
			handler: async (input: { folderId: string; name: string }) => {
				AuthGuard.require(hasAuth, 'update_folder');

				return Projections.projectFolder(await api.decks.updateFolder(input.folderId, input.name));
			},
			inputSchema: z.object({
				folderId: folderIdField,
				name: z.string().trim().min(1).describe('New folder path.'),
			}),
			name: 'update_folder',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete one library folder by id. Decks inside are not deleted by this call.',
			handler: async (input: { folderId: string }) => {
				AuthGuard.require(hasAuth, 'delete_folder');
				await api.decks.deleteFolder(input.folderId);

				return { success: true };
			},
			inputSchema: z.object({ folderId: folderIdField }),
			name: 'delete_folder',
		});

		ToolRegistrar.register(server, {
			description: 'Move one deck into a library folder.',
			handler: async (input: { deckId: string; folderId: string }) => {
				AuthGuard.require(hasAuth, 'add_deck_to_folder');
				await api.decks.addDeckToFolder(input.folderId, input.deckId);

				return { success: true };
			},
			inputSchema: z.object({ deckId: deckIdField, folderId: folderIdField }),
			name: 'add_deck_to_folder',
		});

		ToolRegistrar.register(server, {
			description: 'Remove one deck from a library folder.',
			handler: async (input: { deckId: string; folderId: string }) => {
				AuthGuard.require(hasAuth, 'remove_deck_from_folder');
				await api.decks.removeDeckFromFolder(input.folderId, input.deckId);

				return { success: true };
			},
			inputSchema: z.object({ deckId: deckIdField, folderId: folderIdField }),
			name: 'remove_deck_from_folder',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'List pending co-author requests of the signed-in account with compact deck and user summaries.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) => {
				AuthGuard.require(hasAuth, 'list_author_requests');
				const requests = await api.decks.authorRequests();
				if (input.detail === 'full') {
					return requests;
				}
				if (input.fields !== undefined && input.fields.length > 0) {
					return requests.map(request => Projections.pickFields(request, input.fields ?? []));
				}

				return requests.map(request => ({
					deck: Projections.projectDeck(request.deck),
					user: this.projectAuthor(request.user),
				}));
			},
			inputSchema: z.object(projectionFields),
			name: 'list_author_requests',
		});

		ToolRegistrar.register(server, {
			description: 'Invite a user to become a co-author of a deck.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema>; username: string }) => {
				AuthGuard.require(hasAuth, 'request_deck_author');

				return this.projectAuthor(await api.decks.requestAuthor(input.deck, input.username));
			},
			inputSchema: z.object({ deck: deckReferenceSchema, username: usernameField }),
			name: 'request_deck_author',
		});

		ToolRegistrar.register(server, {
			description: 'Accept a pending co-author request for a deck by internal id.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'accept_author_request');
				await api.decks.acceptAuthorRequest(input.internalId);

				return { success: true };
			},
			inputSchema: z.object({ internalId: internalIdField }),
			name: 'accept_author_request',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Reject a pending co-author request for a deck by internal id.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'reject_author_request');
				await api.decks.rejectAuthorRequest(input.internalId);

				return { success: true };
			},
			inputSchema: z.object({ internalId: internalIdField }),
			name: 'reject_author_request',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove a co-author from a deck.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema>; username: string }) => {
				AuthGuard.require(hasAuth, 'remove_deck_author');
				await api.decks.removeAuthor(input.deck, input.username);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema, username: usernameField }),
			name: 'remove_deck_author',
		});

		ToolRegistrar.register(server, {
			description: 'Allow the other authors of a deck to edit it.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'allow_deck_editing');
				await api.decks.allowEditing(input.deck);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema }),
			name: 'allow_deck_editing',
		});
	}

	private static projectAuthor(author: AuthorType): unknown {
		return {
			badges: author.badges,
			displayName: author.displayName,
			profileImageUrl: author.profileImageUrl,
			userName: author.userName,
		};
	}
}

export default AuthDeckOrgTools;
