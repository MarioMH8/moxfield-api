import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { CardType, default as MoxfieldApi } from '../../src';
import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const collectorNumberField = z.union([z.string(), z.number()]).describe('Collector number inside the set.');
const codeField = z.string().trim().min(1).describe('Set code, for example mh1.');
const uniqueCardIdsSchema = z
	.array(z.string().trim().min(1))
	.min(1)
	.describe('Oracle identity uniqueCardIds to resolve.');

class CardTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Resolve one card from its Moxfield printing id or Scryfall id (compact summary by default).',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				id: string;
			}) => this.projectCardResult(await api.cards.byId(input.id), input),
			inputSchema: z.object({
				...projectionFields,
				id: z.string().trim().min(1).describe('Moxfield printing id or Scryfall id.'),
			}),
			name: 'get_card_by_id',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Resolve one card from its set code and collector number.',
			handler: async (input: {
				collectorNumber: number | string;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				set: string;
			}) => this.projectCardResult(await api.cards.bySet(input.set, input.collectorNumber), input),
			inputSchema: z.object({
				...projectionFields,
				collectorNumber: collectorNumberField,
				set: codeField,
			}),
			name: 'get_card_by_set',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Answer the cheapest printing per card and provider for the given uniqueCardIds.',
			handler: async (input: { uniqueCardIds: string[] }) =>
				await api.cards.cheapestPrintings(input.uniqueCardIds),
			inputSchema: z.object({ uniqueCardIds: uniqueCardIdsSchema }),
			name: 'get_cheapest_printings',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read a card page payload: the default card plus every known printing.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				id: string;
			}) => {
				const result = await api.cards.details(input.id);
				if (input.detail === 'full') {
					return result;
				}

				return {
					card: this.projectCardResult(result.card, { detail: input.detail, fields: input.fields }),
					editions: result.editions,
				};
			},
			inputSchema: z.object({
				...projectionFields,
				id: z.string().trim().min(1).describe('Printing id.'),
			}),
			name: 'get_card_details',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List every printing of a card by uniqueCardId.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				uniqueCardId: string;
			}) => this.projectCardArray(await api.cards.editions(input.uniqueCardId), input),
			inputSchema: z.object({
				...projectionFields,
				uniqueCardId: z.string().trim().min(1).describe('Unique card id shared by all printings.'),
			}),
			name: 'get_card_editions',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Resolve one exact card printing by name, optionally narrowed by set and collector number.',
			handler: async (input: {
				collectorNumber?: number | string | undefined;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				name: string;
				set?: string | undefined;
			}) => {
				const card = await api.cards.lookup({
					collectorNumber: input.collectorNumber,
					name: input.name,
					set: input.set,
				});

				return this.projectCardResult(card, input);
			},
			inputSchema: z.object({
				...projectionFields,
				collectorNumber: collectorNumberField.optional(),
				name: z.string().trim().min(1).describe('Exact card name.'),
				set: z.string().trim().min(1).optional().describe('Optional set code.'),
			}),
			name: 'lookup_card',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Resolve the best match for a partial card name (fuzzy), optionally restricted to one set.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				fuzzy: string;
				set?: string | undefined;
			}) => {
				const card = await api.cards.named(input.fuzzy, { set: input.set });

				return this.projectCardResult(card, input);
			},
			inputSchema: z.object({
				...projectionFields,
				fuzzy: z.string().trim().min(1).describe('Partial card name to resolve.'),
				set: z.string().trim().min(1).optional().describe('Optional set code.'),
			}),
			name: 'get_card_by_name_fuzzy',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the price history of one printing (one point per day).',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				id: string;
			}) => this.projectCardArray(await api.cards.prices(input.id), input),
			inputSchema: z.object({
				...projectionFields,
				id: z.string().trim().min(1).describe('Printing id.'),
			}),
			name: 'get_card_prices',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List official rulings of one card by uniqueCardId.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				uniqueCardId: string;
			}) => this.projectCardArray(await api.cards.rulings(input.uniqueCardId), input),
			inputSchema: z.object({
				...projectionFields,
				uniqueCardId: z.string().trim().min(1).describe('Unique card id shared by all printings.'),
			}),
			name: 'get_card_rulings',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Resolve a card name read by a scanner and report whether the match is exact, set or fallback.',
			handler: async (input: {
				collectorNumber?: number | string | undefined;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				name: string;
				set?: string | undefined;
			}) => {
				const result = await api.cards.scan(input.name, {
					collectorNumber: input.collectorNumber,
					set: input.set,
				});
				if (input.detail === 'full') {
					return result;
				}

				return {
					card: Projections.projectCardSummary(result.card),
					match: result.match,
				};
			},
			inputSchema: z.object({
				...projectionFields,
				collectorNumber: collectorNumberField.optional(),
				name: z.string().trim().min(1).describe('Card name read by the scanner.'),
				set: z.string().trim().min(1).optional().describe('Set code from the card.'),
			}),
			name: 'scan_card',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Search public cards with Scryfall syntax and return one page of compact card summaries.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				pageNumber?: number | undefined;
				query: string;
			}) => {
				const result = await api.cards.search(input.query, { pageNumber: input.pageNumber });
				if (input.detail === 'full') {
					return result;
				}

				return {
					...result,
					data: Projections.projectCardList(result.data, { detail: input.detail, fields: input.fields }),
				};
			},
			inputSchema: z.object({
				...projectionFields,
				pageNumber: z.number().int().positive().optional().describe('1-based page number.'),
				query: z.string().trim().min(1).describe('Scryfall-style card query.'),
			}),
			name: 'search_cards',
		});
	}

	private static projectCardArray(
		items: readonly object[],
		options: undefined | { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }
	): unknown {
		if (options?.fields !== undefined && options.fields.length > 0) {
			return items.map(item => Projections.pickFields(item as Record<string, unknown>, options.fields ?? []));
		}

		return items;
	}

	private static projectCardResult(
		card: CardType,
		options: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }
	): unknown {
		return Projections.projectCard(card, options);
	}
}

export default CardTools;
