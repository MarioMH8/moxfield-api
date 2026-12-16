import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type MoxfieldApi from '../../src';
import Projections from './projections';
import ToolRegistrar from './register';
import { paginationFields, projectionFields } from './schemas';

const projectionInput = {
	...projectionFields,
};

class LookupPublicTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Fetch a public Moxfield user profile by exact user name.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				username: string;
			}) => Projections.projectUserProfile(await api.users.findById(input.username), input),
			inputSchema: z.object({
				...projectionInput,
				username: z.string().trim().min(1).describe('Exact Moxfield user name.'),
			}),
			name: 'get_user',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Search public Moxfield users by a user name filter of at least 3 characters.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				filter: string;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				const { detail, fields, ...options } = input;
				const page = await api.users.search(options.filter, {
					pageNumber: options.pageNumber,
					pageSize: options.pageSize,
				});

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectUserSummary(value)
				);
			},
			inputSchema: z.object({
				...paginationFields,
				...projectionInput,
				filter: z.string().trim().min(3).describe('Free-text user name filter (at least 3 characters).'),
			}),
			name: 'search_users',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Fetch Moxfield top, newest, most viewed and most followed users plus the spotlight profile.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) =>
				Projections.projectUserTop(await api.users.top(), input),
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
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) =>
				Projections.projectCardList(await api.commander.gameChangers(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_commander_game_changers',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the Commander bracket extra turn cards with compact card summaries.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) =>
				Projections.projectCardList(await api.commander.extraTurns(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_commander_extra_turns',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the Commander bracket mass land denial cards with compact card summaries.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) =>
				Projections.projectCardList(await api.commander.massLandDenial(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_commander_mass_land_denial',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Preview a deck hosted on a supported external site (for example Archidekt) without creating it.',
			handler: async (input: { pricingProvider?: string | undefined; remoteUrl: string }) =>
				Projections.projectRemotePreview(
					await api.decks.remotePreview(input.remoteUrl, {
						pricingProvider: input.pricingProvider,
					})
				),
			inputSchema: z.object({
				pricingProvider: z.string().optional().describe('Affiliate pricing provider.'),
				remoteUrl: z.string().trim().min(1).describe('URL of the external deck to preview.'),
			}),
			name: 'preview_remote_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the EDHREC card recommendations for a public Commander deck.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				excludeLands?: boolean | undefined;
				fields?: string[] | undefined;
				forUser?: boolean | undefined;
				pricingProvider?: string | undefined;
				publicDeckId: string;
			}) => {
				const { detail, fields, publicDeckId, ...options } = input;
				const result = await api.decks.edhrec(publicDeckId, options);

				return Projections.projectEdhrec(result, { detail, fields });
			},
			inputSchema: z.object({
				...projectionInput,
				excludeLands: z.boolean().optional().describe('Leave land recommendations out.'),
				forUser: z.boolean().optional().describe('Ask for the viewer own recommendations.'),
				pricingProvider: z.string().optional().describe('Affiliate pricing provider.'),
				publicDeckId: z.string().trim().min(1).describe('Public id of a Commander deck.'),
			}),
			name: 'get_deck_edhrec',
		});
	}
}

export default LookupPublicTools;
