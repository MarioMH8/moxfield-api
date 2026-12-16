import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type MoxfieldApi from '../../src';
import Projections from './projections';
import ToolRegistrar from './register';
import { paginationFields, projectionFields } from './schemas';

const deckSearchFields = {
	authorUserNames: z.array(z.string().min(1)).optional().describe('Restrict results to these authors.'),
	board: z.string().optional().describe('Board that must contain the filtered card.'),
	cardId: z.string().optional().describe('Card id that must be in the deck.'),
	commanderCardId: z.string().optional().describe('Commander card id.'),
	commanderSignatureSpellCardId: z.string().optional().describe('Commander signature spell card id.'),
	companionCardId: z.string().optional().describe('Companion card id.'),
	deckName: z.string().optional().describe('Deck name filter.'),
	filter: z.string().optional().describe('Free-text Moxfield filter.'),
	fmt: z.string().optional().describe('Format filter, for example commander.'),
	hubName: z.string().optional().describe('Hub name filter.'),
	includePinned: z.boolean().optional().describe('Whether to include pinned decks.'),
	maxBracket: z.number().int().optional().describe('Maximum Commander bracket.'),
	minBracket: z.number().int().optional().describe('Minimum Commander bracket.'),
	partnerCardId: z.string().optional().describe('Partner card id.'),
	partnerSignatureSpellCardId: z.string().optional().describe('Partner signature spell card id.'),
	q: z.string().optional().describe('Alias for deckName: searches by deck name.'),
	sfw: z.boolean().optional().describe('Use the SFW search endpoint (default true).'),
	showIllegal: z.boolean().optional().describe('Include decks illegal in their format.'),
	sort: z.enum(['mostLiked', 'mostViewed', 'recent']).optional().describe('Convenience sort shorthand.'),
	sortDirection: z.enum(['ascending', 'descending']).optional().describe('Sort direction.'),
	sortType: z
		.enum(['colors', 'comments', 'created', 'deckBracket', 'format', 'likes', 'updated', 'views'])
		.optional()
		.describe('Sort field.'),
};

interface DeckSearchInput {
	authorUserNames?: string[] | undefined;
	board?: string | undefined;
	cardId?: string | undefined;
	commanderCardId?: string | undefined;
	commanderSignatureSpellCardId?: string | undefined;
	companionCardId?: string | undefined;
	deckName?: string | undefined;
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
	filter?: string | undefined;
	fmt?: string | undefined;
	hubName?: string | undefined;
	includePinned?: boolean | undefined;
	maxBracket?: number | undefined;
	minBracket?: number | undefined;
	partnerCardId?: string | undefined;
	partnerSignatureSpellCardId?: string | undefined;
	q?: string | undefined;
	sfw?: boolean | undefined;
	showIllegal?: boolean | undefined;
	sort?: 'mostLiked' | 'mostViewed' | 'recent' | undefined;
	sortDirection?: 'ascending' | 'descending' | undefined;
	sortType?: 'colors' | 'comments' | 'created' | 'deckBracket' | 'format' | 'likes' | 'updated' | 'views' | undefined;
}

class DeckSearchTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Search public Moxfield decks with pagination, filters, commander/card criteria and sorting. Results are compact deck summaries by default.',
			handler: async (
				input: DeckSearchInput & { pageNumber?: number | undefined; pageSize?: number | undefined }
			) => {
				const { detail, fields, ...options } = input;
				const page = await api.deckSearch.search(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: z.object({
				...deckSearchFields,
				...paginationFields,
				...projectionFields,
			}),
			name: 'search_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Aggregates up to limit deck search results across pages, with the same filters as search_decks. Results are compact deck summaries by default.',
			handler: async (input: DeckSearchInput & { limit: number; pageSize?: number | undefined }) => {
				const { detail, fields, ...options } = input;
				const page = await api.deckSearch.searchTop(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: z.object({
				...deckSearchFields,
				...projectionFields,
				limit: z.number().int().positive().describe('Maximum total results to return.'),
				pageSize: z.number().int().min(1).max(100).optional().describe('Page size used while paginating.'),
			}),
			name: 'search_decks_top',
		});
	}
}

export default DeckSearchTools;
export type { DeckSearchInput };
