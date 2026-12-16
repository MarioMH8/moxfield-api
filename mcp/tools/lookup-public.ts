import type {
	DeckEdhrecOptions,
	DeckRemotePreviewOptions,
	default as MoxfieldApi,
	UserSearchOptions,
} from '@lib/moxfield-api';
import DeckEdhrecOptionsSchema from '@lib/schemas/input/decks/deck-edhrec-options.schema';
import DeckRemotePreviewOptionsSchema from '@lib/schemas/input/decks/deck-remote-preview-options.schema';
import UserSearchOptionsSchema from '@lib/schemas/input/users/user-search-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const projectionInput = {
	...projectionFields,
};

interface ProjectionInput {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

const searchUsersSchema = UserSearchOptionsSchema.extend({
	...projectionInput,
	filter: z.string().trim().min(3).describe('Free-text user name filter (at least 3 characters).'),
});

const previewRemoteDeckSchema = DeckRemotePreviewOptionsSchema.extend({
	remoteUrl: z.string().trim().min(1).describe('URL of the external deck to preview.'),
});

const deckEdhrecSchema = DeckEdhrecOptionsSchema.extend({
	...projectionInput,
	publicDeckId: z
		.string()
		.trim()
		.min(1)
		.describe('Public id (the `publicId` field) of a Commander deck, never its internal `id`.'),
});

class LookupPublicTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Fetch a public Moxfield user profile by exact user name.',
			handler: async (input: ProjectionInput & { username: string }) =>
				Projections.projectUserProfile(await api.users.findById(input.username), input),
			inputSchema: z.object({
				...projectionInput,
				username: z.string().trim().min(1).describe('Exact Moxfield user name.'),
			}),
			name: 'get_user',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Search public Moxfield users by a user name filter of at least 3 characters.',
			handler: async (input: ProjectionInput & UserSearchOptions & { filter: string }) => {
				const { detail, fields, filter, ...options } = input;
				const page = await api.users.search(filter, options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectUserSummary(value)
				);
			},
			inputSchema: searchUsersSchema,
			name: 'search_users',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Fetch Moxfield top, newest, most viewed and most followed users plus the spotlight profile.',
			handler: async (input: ProjectionInput) => Projections.projectUserTop(await api.users.top(), input),
			inputSchema: z.object(projectionInput),
			name: 'get_top_users',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Find cards by name in Moxfield. Returns compact card summaries; use detail="full" or fields for raw cards.',
			handler: async (input: {
				count?: number | undefined;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				q: string;
			}) => {
				const result = await api.cardsNamed.findByName(input.q, input.count);
				const options = { detail: input.detail, fields: input.fields };
				if (options.detail === 'full') {
					return result;
				}

				return { cards: Projections.projectCardList(result.cards, options) };
			},
			inputSchema: z.object({
				...projectionInput,
				count: z.number().int().min(1).max(100).optional().describe('Maximum cards to return (default 10).'),
				q: z.string().min(1).describe('Card name to search for.'),
			}),
			name: 'find_cards_by_name',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Find the first card matching a name; returns null when Moxfield returns no card.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				q: string;
			}) => {
				const card = await api.cardsNamed.findFirstByName(input.q);

				// eslint-disable-next-line unicorn/no-null -- MCP callers expect an explicit null when no card matches
				return card === undefined ? null : Projections.projectCard(card, input);
			},
			inputSchema: z.object({
				...projectionInput,
				q: z.string().min(1).describe('Card name to search for.'),
			}),
			name: 'find_first_card_by_name',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the Commander bracket game changer cards with compact card summaries.',
			handler: async (input: ProjectionInput) =>
				Projections.projectCardList(await api.commander.gameChangers(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_commander_game_changers',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the Commander bracket extra turn cards with compact card summaries.',
			handler: async (input: ProjectionInput) =>
				Projections.projectCardList(await api.commander.extraTurns(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_commander_extra_turns',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the Commander bracket mass land denial cards with compact card summaries.',
			handler: async (input: ProjectionInput) =>
				Projections.projectCardList(await api.commander.massLandDenial(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_commander_mass_land_denial',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Preview a deck hosted on a supported external site (for example Archidekt) without creating it.',
			handler: async (input: DeckRemotePreviewOptions & { remoteUrl: string }) => {
				const { remoteUrl, ...options } = input;

				return Projections.projectRemotePreview(await api.decks.remotePreview(remoteUrl, options));
			},
			inputSchema: previewRemoteDeckSchema,
			name: 'preview_remote_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the EDHREC card recommendations for a public Commander deck.',
			handler: async (input: DeckEdhrecOptions & ProjectionInput & { publicDeckId: string }) => {
				const { detail, fields, publicDeckId, ...options } = input;
				const result = await api.decks.edhrec(publicDeckId, options);

				return Projections.projectEdhrec(result, { detail, fields });
			},
			inputSchema: deckEdhrecSchema,
			name: 'get_deck_edhrec',
		});
	}
}

export default LookupPublicTools;
