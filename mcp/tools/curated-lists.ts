import type {
	CuratedDeckCreateOptions,
	CuratedDeckListOptions,
	CuratedDeckUpdateOptions,
	default as MoxfieldApi,
} from '@lib/moxfield-api';
import CuratedDeckAddDeckOptionsSchema from '@lib/schemas/input/curated-decks/curated-deck-add-deck-options.schema';
import CuratedDeckCreateOptionsSchema from '@lib/schemas/input/curated-decks/curated-deck-create-options.schema';
import CuratedDeckListOptionsSchema from '@lib/schemas/input/curated-decks/curated-deck-list-options.schema';
import CuratedDeckUpdateOptionsSchema from '@lib/schemas/input/curated-decks/curated-deck-update-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { paginationFields, projectionFields } from './schemas';

interface ProjectionInput {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

const curatedDeckIdField = z
	.string()
	.trim()
	.min(1)
	.describe('Curated list id: the `id` field from list_curated_decks or list_curated_decks_by_user.');
const usernameField = z.string().trim().min(1).describe('Moxfield user name.');
const deckIdField = z.string().trim().min(1).describe('Internal deck id (`decks[].id`) to add to the list.');

const listCuratedDecksSchema = CuratedDeckListOptionsSchema.extend(projectionFields);
const listCuratedDecksByUserSchema = CuratedDeckListOptionsSchema.extend({
	...projectionFields,
	username: usernameField,
});
const curatedDeckReadSchema = z.object({
	...projectionFields,
	id: curatedDeckIdField,
});
const curatedDeckDecksSchema = z.object({
	...projectionFields,
	...paginationFields,
	id: curatedDeckIdField,
});
const curatedDeckIdSchema = z.object({ id: curatedDeckIdField });
const updateCuratedDeckSchema = CuratedDeckUpdateOptionsSchema.extend({ id: curatedDeckIdField });
const deckAddSchema = CuratedDeckAddDeckOptionsSchema.extend({ id: curatedDeckIdField });
const deckRemoveSchema = z.object({ deckId: deckIdField, id: curatedDeckIdField });

class CuratedListTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'List the signed-in account curated lists (former bookmarks) with compact summaries by default.',
			handler: async (input: CuratedDeckListOptions & ProjectionInput) => {
				AuthGuard.require(hasAuth, 'list_curated_decks');
				const { detail, fields, ...options } = input;
				const page = await api.curatedDecks.list(options);

				return Projections.projectCuratedDeckListPage(page, { detail, fields });
			},
			inputSchema: listCuratedDecksSchema,
			name: 'list_curated_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of curated lists by a Moxfield user.',
			handler: async (input: CuratedDeckListOptions & ProjectionInput & { username: string }) => {
				AuthGuard.require(hasAuth, 'list_curated_decks_by_user');
				const { detail, fields, username, ...options } = input;
				const page = await api.curatedDecks.byUser(username, options);

				return Projections.projectCuratedDeckListPage(page, { detail, fields });
			},
			inputSchema: listCuratedDecksByUserSchema,
			name: 'list_curated_decks_by_user',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Read one curated list with its first page of decks; compact by default, with detail="full" or fields for raw data.',
			handler: async (input: ProjectionInput & { id: string }) => {
				AuthGuard.require(hasAuth, 'get_curated_deck');

				return Projections.projectCuratedDeckDetail(await api.curatedDecks.get(input.id), input);
			},
			inputSchema: curatedDeckReadSchema,
			name: 'get_curated_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of the decks inside a curated list.',
			handler: async (
				input: ProjectionInput & { id: string; pageNumber?: number | undefined; pageSize?: number | undefined }
			) => {
				AuthGuard.require(hasAuth, 'list_curated_deck_decks');
				const { detail, fields, id, ...options } = input;
				const page = await api.curatedDecks.decks(id, options);

				return Projections.projectCuratedDeckDecksPage(page, { detail, fields });
			},
			inputSchema: curatedDeckDecksSchema,
			name: 'list_curated_deck_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the signed-in viewer state (notes, liked, pinned) for a curated list.',
			handler: async (input: { id: string }) => {
				AuthGuard.require(hasAuth, 'get_curated_deck_viewer');

				return await api.curatedDecks.viewer(input.id);
			},
			inputSchema: curatedDeckIdSchema,
			name: 'get_curated_deck_viewer',
		});

		ToolRegistrar.register(server, {
			description: 'Create a curated list and return its new id.',
			handler: async (input: CuratedDeckCreateOptions) => {
				AuthGuard.require(hasAuth, 'create_curated_deck');

				return await api.curatedDecks.create(input);
			},
			inputSchema: CuratedDeckCreateOptionsSchema,
			name: 'create_curated_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Update one curated list; only provided fields are changed.',
			handler: async (input: CuratedDeckUpdateOptions & { id: string }) => {
				AuthGuard.require(hasAuth, 'update_curated_deck');
				const { id, ...options } = input;
				await api.curatedDecks.update(id, options);

				return { success: true };
			},
			inputSchema: updateCuratedDeckSchema,
			name: 'update_curated_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete one curated list by id.',
			handler: async (input: { id: string }) => {
				AuthGuard.require(hasAuth, 'delete_curated_deck');
				await api.curatedDecks.delete(input.id);

				return { success: true };
			},
			inputSchema: curatedDeckIdSchema,
			name: 'delete_curated_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Add one deck to a curated list, optionally under a folder label.',
			handler: async (input: { deckId: string; folder?: string | undefined; id: string }) => {
				AuthGuard.require(hasAuth, 'add_deck_to_curated_deck');
				const { id, ...options } = input;
				await api.curatedDecks.addDeck(id, options);

				return { success: true };
			},
			inputSchema: deckAddSchema,
			name: 'add_deck_to_curated_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove one deck from a curated list.',
			handler: async (input: { deckId: string; id: string }) => {
				AuthGuard.require(hasAuth, 'remove_deck_from_curated_deck');
				await api.curatedDecks.removeDeck(input.id, input.deckId);

				return { success: true };
			},
			inputSchema: deckRemoveSchema,
			name: 'remove_deck_from_curated_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Like one curated list.',
			handler: async (input: { id: string }) => {
				AuthGuard.require(hasAuth, 'like_curated_deck');
				await api.curatedDecks.like(input.id);

				return { success: true };
			},
			inputSchema: curatedDeckIdSchema,
			name: 'like_curated_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Remove the like from one curated list.',
			handler: async (input: { id: string }) => {
				AuthGuard.require(hasAuth, 'unlike_curated_deck');
				await api.curatedDecks.unlike(input.id);

				return { success: true };
			},
			inputSchema: curatedDeckIdSchema,
			name: 'unlike_curated_deck',
		});
	}
}

export default CuratedListTools;
