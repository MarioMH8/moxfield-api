import type {
	DeckCommentRepliesOptions,
	DeckCommentsOptions,
	DeckExportFormat,
	DeckHistoryOptions,
	default as MoxfieldApi,
} from '@lib/moxfield-api';
import DeckCommentRepliesOptionsSchema from '@lib/schemas/input/deck-list/deck-comment-replies-options.schema';
import DeckCommentsOptionsSchema from '@lib/schemas/input/deck-list/deck-comments-options.schema';
import DeckExportFormatSchema from '@lib/schemas/input/deck-list/deck-export-format.schema';
import DeckHistoryOptionsSchema from '@lib/schemas/input/deck-list/deck-history-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const idOrUrlField = z
	.string()
	.trim()
	.min(1)
	.describe('Public deck id (the `publicId` field) or full Moxfield deck URL, never the internal `id`.');
const commentIdField = z.string().trim().min(1).describe('Comment id.');

interface ProjectionInput {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

const deckProjectionSchema = z.object({
	...projectionFields,
	idOrUrl: idOrUrlField,
});

const exportDeckSchema = z.object({
	format: DeckExportFormatSchema.describe('Export format.'),
	idOrUrl: idOrUrlField,
});

const deckCommentsSchema = DeckCommentsOptionsSchema.extend({
	...projectionFields,
	idOrUrl: idOrUrlField,
});

const commentRepliesSchema = DeckCommentRepliesOptionsSchema.extend({
	...projectionFields,
	commentId: commentIdField,
});

const deckHistorySchema = DeckHistoryOptionsSchema.extend({
	...projectionFields,
	idOrUrl: idOrUrlField,
});

const filterDeckSchema = z.object({
	idOrUrl: idOrUrlField,
	query: z.string().trim().min(1).describe('Scryfall-style query, for example t:creature or cmc<=2.'),
});

class DeckPublicTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Find a Moxfield deck by public id or URL. Returns a compact summary with ids, counts, version and URL; use detail="full" or fields to inspect the raw deck.',
			handler: async (input: ProjectionInput & { idOrUrl: string }) =>
				Projections.projectDeck(await api.deckList.findById(input.idOrUrl), input),
			inputSchema: deckProjectionSchema,
			name: 'get_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Export a deck as text in one of Moxfield built-in formats (full, plaintext, mtga, mtgo).',
			handler: async (input: { format: DeckExportFormat; idOrUrl: string }) =>
				await api.deckList.export(input.idOrUrl, input.format),
			inputSchema: exportDeckSchema,
			name: 'export_deck',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of comments on a public deck, with compact comment summaries.',
			handler: async (input: DeckCommentsOptions & ProjectionInput & { idOrUrl: string }) => {
				const { detail, fields, idOrUrl, ...options } = input;
				const page = await api.deckList.comments(idOrUrl, options);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectComment(value));
			},
			inputSchema: deckCommentsSchema,
			name: 'get_deck_comments',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of replies to a single comment.',
			handler: async (input: DeckCommentRepliesOptions & ProjectionInput & { commentId: string }) => {
				const { commentId, detail, fields, ...options } = input;
				const page = await api.deckList.replies(commentId, options);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectComment(value));
			},
			inputSchema: commentRepliesSchema,
			name: 'get_comment_replies',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List one page of change history for a public deck, with compact card summaries.',
			handler: async (input: DeckHistoryOptions & ProjectionInput & { idOrUrl: string }) => {
				const { detail, fields, idOrUrl, ...options } = input;
				const page = await api.deckList.history(idOrUrl, options);

				return Projections.projectPage(page, { detail, fields }, item => Projections.projectHistoryItem(item));
			},
			inputSchema: deckHistorySchema,
			name: 'get_deck_history',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Run a Scryfall-style card filter inside a public deck and return the matching card ids.',
			handler: async (input: { idOrUrl: string; query: string }) =>
				await api.deckList.filter(input.idOrUrl, input.query),
			inputSchema: filterDeckSchema,
			name: 'filter_deck_cards',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Fetch the long-form primer markdown of a public deck.',
			handler: async (input: ProjectionInput & { idOrUrl: string }) =>
				Projections.projectPrimer(await api.deckList.primer(input.idOrUrl), {
					detail: input.detail,
					fields: input.fields,
				}),
			inputSchema: deckProjectionSchema,
			name: 'get_deck_primer',
		});
	}
}

export default DeckPublicTools;
