import type { DeckSearchOptions, DeckSearchTopOptions, default as MoxfieldApi } from '@lib/moxfield-api';
import DeckSearchOptionsSchema from '@lib/schemas/input/deck-search/deck-search-options.schema';
import DeckSearchTopOptionsSchema from '@lib/schemas/input/deck-search/deck-search-top-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';

import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const searchSchema = DeckSearchOptionsSchema.extend(projectionFields);
const searchTopSchema = DeckSearchTopOptionsSchema.extend(projectionFields);

interface ProjectionInput {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

interface DeckSearchInput extends DeckSearchOptions, ProjectionInput {}

interface DeckSearchTopInput extends DeckSearchTopOptions, ProjectionInput {}

class DeckSearchTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Search public Moxfield decks with pagination, filters, commander/card criteria and sorting. Results are compact deck summaries by default.',
			handler: async (input: DeckSearchInput) => {
				const { detail, fields, ...options } = input;
				const page = await api.deckSearch.search(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: searchSchema,
			name: 'search_decks',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Aggregates up to limit deck search results across pages, with the same filters as search_decks. Results are compact deck summaries by default.',
			handler: async (input: DeckSearchTopInput) => {
				const { detail, fields, ...options } = input;
				const page = await api.deckSearch.searchTop(options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: searchTopSchema,
			name: 'search_decks_top',
		});
	}
}

export default DeckSearchTools;
export type { DeckSearchInput };
