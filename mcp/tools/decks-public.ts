import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { BoardTypeType, default as MoxfieldApi } from '../../src';
import Projections from './projections';
import ToolRegistrar from './register';
import { boardTypeSchema, paginationFields, projectionFields } from './schemas';

const idOrUrlField = z.string().trim().min(1).describe('Public deck id or full Moxfield deck URL.');

class DeckPublicTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Find a Moxfield deck by public id or URL. Returns a compact summary with ids, counts, version and URL; use detail="full" or fields to inspect the raw deck.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				idOrUrl: string;
			}) => Projections.projectDeck(await api.deckList.findById(input.idOrUrl), input),
			inputSchema: z.object({
				...projectionFields,
				idOrUrl: idOrUrlField,
			}),
			name: 'get_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Export a deck as text in one of Moxfield built-in formats (full, plaintext, mtga, mtgo).',
			handler: async (input: { format: 'full' | 'mtga' | 'mtgo' | 'plaintext'; idOrUrl: string }) =>
				await api.deckList.export(input.idOrUrl, input.format),
			inputSchema: z.object({
				format: z.enum(['full', 'plaintext', 'mtga', 'mtgo']).describe('Export format.'),
				idOrUrl: idOrUrlField,
			}),
			name: 'export_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of comments on a public deck, with compact comment summaries.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				idOrUrl: string;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
				replyCount?: number | undefined;
				sortDirection?: 'ascending' | 'descending' | undefined;
			}) => {
				const { detail, fields, ...options } = input;
				const page = await api.deckList.comments(input.idOrUrl, options);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectComment(value));
			},
			inputSchema: z.object({
				...paginationFields,
				...projectionFields,
				idOrUrl: idOrUrlField,
				replyCount: z.number().int().min(0).optional().describe('Inline replies attached to each comment.'),
				sortDirection: z.enum(['ascending', 'descending']).optional().describe('Comment sort direction.'),
			}),
			name: 'get_deck_comments',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of replies to a single comment.',
			handler: async (input: {
				commentId: string;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				const { detail, fields, ...options } = input;
				const page = await api.deckList.replies(input.commentId, options);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectComment(value));
			},
			inputSchema: z.object({
				...paginationFields,
				...projectionFields,
				commentId: z.string().trim().min(1).describe('Comment id.'),
			}),
			name: 'get_comment_replies',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of change history for a public deck, with compact card summaries.',
			handler: async (input: {
				boardFilter?: BoardTypeType | undefined;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				idOrUrl: string;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				const { detail, fields, ...options } = input;
				const page = await api.deckList.history(input.idOrUrl, options);

				return Projections.projectPage(page, { detail, fields }, item => Projections.projectHistoryItem(item));
			},
			inputSchema: z.object({
				...paginationFields,
				...projectionFields,
				boardFilter: boardTypeSchema.optional().describe('Restrict history to one board.'),
				idOrUrl: idOrUrlField,
			}),
			name: 'get_deck_history',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Run a Scryfall-style card filter inside a public deck and return the matching card ids.',
			handler: async (input: { idOrUrl: string; query: string }) =>
				await api.deckList.filter(input.idOrUrl, input.query),
			inputSchema: z.object({
				idOrUrl: idOrUrlField,
				query: z.string().trim().min(1).describe('Scryfall-style query, for example t:creature or cmc<=2.'),
			}),
			name: 'filter_deck_cards',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Fetch the long-form primer markdown of a public deck.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				idOrUrl: string;
			}) =>
				Projections.projectPrimer(await api.deckList.primer(input.idOrUrl), {
					detail: input.detail,
					fields: input.fields,
				}),
			inputSchema: z.object({
				...projectionFields,
				idOrUrl: idOrUrlField,
			}),
			name: 'get_deck_primer',
		});
	}
}

export default DeckPublicTools;
