import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type {
	BoardCardType,
	CardType,
	DeckCardMoveType,
	DeckCardMutationType,
	default as MoxfieldApi,
	PrintCardType,
} from '../../src';
import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { boardTypeSchema, colorIdentitySchema, deckReferenceSchema, finishSchema } from './schemas';

const cardIdField = z.string().trim().min(1).describe('Printing id of the board card.');
const uniqueCardIdField = z.string().trim().min(1).describe('Unique card id (uniqueCardId).');
const quantitySchema = z.number().int().min(1).max(99).describe('Number of copies, 1-99.');
const pricingProviderField = z.string().optional().describe('Affiliate pricing provider.');

const printingDataSchema = z.object({
	finish: finishSchema.describe('Finish of this printing.'),
	id: z.string().trim().min(1).describe('Printing id.'),
	isAlter: z.boolean().describe('Whether the printing is an alter.'),
	isProxy: z.boolean().describe('Whether the printing is a proxy.'),
	lang: z.string().min(1).describe('Language code.'),
	quantity: z.number().int().min(1).max(99).describe('Copies of this printing, 1-99.'),
});

const movePrintingDataSchema = z
	.array(z.record(z.string(), z.unknown()))
	.optional()
	.describe('PrintCardType entries from the board card response.');

const updateCardSchema = z.object({
	board: boardTypeSchema.describe('Board that holds the card.'),
	cardId: cardIdField,
	deck: deckReferenceSchema,
	finish: finishSchema.optional().describe('New finish; omitted keeps the current one.'),
	printingData: z.array(printingDataSchema).optional().describe('Per-printing breakdown when supported.'),
	quantity: quantitySchema,
});
type UpdateCardInput = z.infer<typeof updateCardSchema>;

class AuthDeckCardTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			description: 'Add copies of a printing to a board of a deck.',
			handler: async (input: {
				board: z.infer<typeof boardTypeSchema>;
				cardId: string;
				deck: z.infer<typeof deckReferenceSchema>;
				finish?: undefined | z.infer<typeof finishSchema>;
				quantity: number;
				usePrefPrinting?: boolean | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'add_card');
				const result = await api.decks.addCard(input.deck, input.board, {
					cardId: input.cardId,
					finish: input.finish,
					quantity: input.quantity,
					usePrefPrinting: input.usePrefPrinting,
				});

				return this.projectCardMutation(result);
			},
			inputSchema: z.object({
				board: boardTypeSchema.describe('Target board.'),
				cardId: cardIdField,
				deck: deckReferenceSchema,
				finish: finishSchema.optional().describe('Finish of the copies.'),
				quantity: quantitySchema,
				usePrefPrinting: z
					.boolean()
					.optional()
					.describe('Resolve the viewer preferred printing (default true).'),
			}),
			name: 'add_card',
		});

		ToolRegistrar.register(server, {
			description: 'Update the quantity, finish or per-printing breakdown of a board card.',
			handler: async (input: UpdateCardInput) => {
				AuthGuard.require(hasAuth, 'update_card');
				const result = await api.decks.updateCard(input.deck, input.board, input.cardId, {
					finish: input.finish,
					printingData: input.printingData,
					quantity: input.quantity,
				});

				return {
					autoBracket: result.autoBracket,
					card: Projections.projectCardSummary(result.card),
				};
			},
			inputSchema: updateCardSchema,
			name: 'update_card',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove one board card (all copies) from a deck.',
			handler: async (input: {
				board: z.infer<typeof boardTypeSchema>;
				cardId: string;
				deck: z.infer<typeof deckReferenceSchema>;
			}) => {
				AuthGuard.require(hasAuth, 'remove_card');

				return await api.decks.removeCard(input.deck, input.board, input.cardId);
			},
			inputSchema: z.object({
				board: boardTypeSchema.describe('Board that holds the card.'),
				cardId: cardIdField,
				deck: deckReferenceSchema,
			}),
			name: 'remove_card',
		});

		ToolRegistrar.register(server, {
			description: 'Move copies of one board card to another board of the same deck.',
			handler: async (input: {
				cardId: string;
				deck: z.infer<typeof deckReferenceSchema>;
				quantity: number;
				source: z.infer<typeof boardTypeSchema>;
				sourcePrintingData?: Record<string, unknown>[] | undefined;
				target: z.infer<typeof boardTypeSchema>;
				targetPrintingData?: Record<string, unknown>[] | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'move_card');
				const result = await api.decks.moveCard(input.deck, input.source, input.cardId, input.target, {
					quantity: input.quantity,
					sourcePrintingData: input.sourcePrintingData as unknown as PrintCardType[] | undefined,
					targetPrintingData: input.targetPrintingData as unknown as PrintCardType[] | undefined,
				});

				return this.projectMoveResult(result);
			},
			inputSchema: z.object({
				cardId: cardIdField,
				deck: deckReferenceSchema,
				quantity: quantitySchema,
				source: boardTypeSchema.describe('Source board.'),
				sourcePrintingData: movePrintingDataSchema,
				target: boardTypeSchema.describe('Target board.'),
				targetPrintingData: movePrintingDataSchema,
			}),
			name: 'move_card',
		});

		ToolRegistrar.register(server, {
			description: 'Replace the commanders of a deck with the supplied printing ids.',
			handler: async (input: {
				commanderCardId?: string | undefined;
				commanderSignatureSpellCardId?: string | undefined;
				deck: z.infer<typeof deckReferenceSchema>;
				partnerCardId?: string | undefined;
				partnerSignatureSpellCardId?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'set_commanders');
				const result = await api.decks.setCommanders(input.deck, {
					commanderCardId: input.commanderCardId,
					commanderSignatureSpellCardId: input.commanderSignatureSpellCardId,
					partnerCardId: input.partnerCardId,
					partnerSignatureSpellCardId: input.partnerSignatureSpellCardId,
				});

				return { deck: Projections.projectDeck(result.deck) };
			},
			inputSchema: z.object({
				commanderCardId: z.string().optional().describe('Commander printing id.'),
				commanderSignatureSpellCardId: z.string().optional().describe('Commander signature spell printing id.'),
				deck: deckReferenceSchema,
				partnerCardId: z.string().optional().describe('Partner printing id.'),
				partnerSignatureSpellCardId: z.string().optional().describe('Partner signature spell printing id.'),
			}),
			name: 'set_commanders',
		});

		ToolRegistrar.register(server, {
			description: 'Set the companion of a deck by printing id.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'set_companion');

				return this.projectBoardCard(await api.decks.setCompanion(input.deck, input.cardId));
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'set_companion',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove the companion from a deck.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'unset_companion');
				await api.decks.unsetCompanion(input.deck);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema }),
			name: 'unset_companion',
		});

		ToolRegistrar.register(server, {
			description: 'Change the finish of one board card.',
			handler: async (input: {
				cardId: string;
				deck: z.infer<typeof deckReferenceSchema>;
				finish: z.infer<typeof finishSchema>;
			}) => {
				AuthGuard.require(hasAuth, 'set_finish');

				return await api.decks.setFinish(input.deck, input.cardId, input.finish);
			},
			inputSchema: z.object({
				cardId: cardIdField,
				deck: deckReferenceSchema,
				finish: finishSchema.describe('New finish.'),
			}),
			name: 'set_finish',
		});

		ToolRegistrar.register(server, {
			description: 'Switch one board card to another printing (edition).',
			handler: async (input: {
				cardId: string;
				deck: z.infer<typeof deckReferenceSchema>;
				finish?: undefined | z.infer<typeof finishSchema>;
				isAlter?: boolean | undefined;
				newEditionCardId: string;
			}) => {
				AuthGuard.require(hasAuth, 'set_edition');
				const result = await api.decks.setEdition(input.deck, input.cardId, {
					finish: input.finish,
					isAlter: input.isAlter,
					newEditionCardId: input.newEditionCardId,
				});

				return this.projectCardEditionResult(result);
			},
			inputSchema: z.object({
				cardId: cardIdField,
				deck: deckReferenceSchema,
				finish: finishSchema.optional().describe('Finish of the copies.'),
				isAlter: z.boolean().optional().describe('Keep the alter flag.'),
				newEditionCardId: z.string().trim().min(1).describe('Printing id of the new edition.'),
			}),
			name: 'set_edition',
		});

		ToolRegistrar.register(server, {
			description: 'Repoint every card of a deck to its cheapest printing.',
			handler: async (input: {
				deck: z.infer<typeof deckReferenceSchema>;
				pricingProvider?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'use_cheapest');
				await api.decks.useCheapest(input.deck, { pricingProvider: input.pricingProvider });

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema, pricingProvider: pricingProviderField }),
			name: 'use_cheapest',
		});

		ToolRegistrar.register(server, {
			description: 'Repoint one card of a deck to its cheapest printing.',
			handler: async (input: {
				cardId: string;
				deck: z.infer<typeof deckReferenceSchema>;
				pricingProvider?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'use_cheapest_card');
				const card = await api.decks.useCheapestCard(input.deck, input.cardId, {
					pricingProvider: input.pricingProvider,
				});

				return Projections.projectCard(card);
			},
			inputSchema: z.object({
				cardId: cardIdField,
				deck: deckReferenceSchema,
				pricingProvider: pricingProviderField,
			}),
			name: 'use_cheapest_card',
		});

		ToolRegistrar.register(server, {
			description: 'Repoint every card of a deck to the viewer preferred printing.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'use_preferred');
				await api.decks.usePreferred(input.deck);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema }),
			name: 'use_preferred',
		});

		ToolRegistrar.register(server, {
			description: 'Turn on the CMC override of one card.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'set_cmc_override');
				await api.decks.setCmcOverride(input.deck, input.cardId);

				return { success: true };
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'set_cmc_override',
		});

		ToolRegistrar.register(server, {
			description: 'Turn off the CMC override of one card.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'unset_cmc_override');
				await api.decks.unsetCmcOverride(input.deck, input.cardId);

				return { success: true };
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'unset_cmc_override',
		});

		ToolRegistrar.register(server, {
			description: 'Turn on the mana cost override of one card.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'set_mana_cost_override');
				await api.decks.setManaCostOverride(input.deck, input.cardId);

				return { success: true };
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'set_mana_cost_override',
		});

		ToolRegistrar.register(server, {
			description: 'Turn off the mana cost override of one card.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'unset_mana_cost_override');
				await api.decks.unsetManaCostOverride(input.deck, input.cardId);

				return { success: true };
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'unset_mana_cost_override',
		});

		ToolRegistrar.register(server, {
			description: 'Turn on the primary type override of one card.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'set_primary_type_override');
				await api.decks.setPrimaryTypeOverride(input.deck, input.cardId);

				return { success: true };
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'set_primary_type_override',
		});

		ToolRegistrar.register(server, {
			description: 'Turn off the primary type override of one card.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'unset_primary_type_override');
				await api.decks.unsetPrimaryTypeOverride(input.deck, input.cardId);

				return { success: true };
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'unset_primary_type_override',
		});

		ToolRegistrar.register(server, {
			description: 'Set the color identity override of one card.',
			handler: async (input: {
				cardId: string;
				colors: ('B' | 'G' | 'R' | 'U' | 'W')[];
				deck: z.infer<typeof deckReferenceSchema>;
			}) => {
				AuthGuard.require(hasAuth, 'set_color_identity_override');
				await api.decks.setColorIdentityOverride(input.deck, input.cardId, input.colors);

				return { success: true };
			},
			inputSchema: z.object({
				cardId: cardIdField,
				colors: z.array(colorIdentitySchema).describe('Color identity letters.'),
				deck: deckReferenceSchema,
			}),
			name: 'set_color_identity_override',
		});

		ToolRegistrar.register(server, {
			description: 'Clear the color identity override of one card.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'unset_color_identity_override');
				await api.decks.unsetColorIdentityOverride(input.deck, input.cardId);

				return { success: true };
			},
			inputSchema: z.object({ cardId: cardIdField, deck: deckReferenceSchema }),
			name: 'unset_color_identity_override',
		});

		ToolRegistrar.register(server, {
			description: 'Include one card in the deck color identity.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema>; uniqueCardId: string }) => {
				AuthGuard.require(hasAuth, 'include_color');
				await api.decks.includeColor(input.deck, input.uniqueCardId);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema, uniqueCardId: uniqueCardIdField }),
			name: 'include_color',
		});

		ToolRegistrar.register(server, {
			description: 'Exclude one card from the deck color identity.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema>; uniqueCardId: string }) => {
				AuthGuard.require(hasAuth, 'exclude_color');
				await api.decks.excludeColor(input.deck, input.uniqueCardId);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema, uniqueCardId: uniqueCardIdField }),
			name: 'exclude_color',
		});
	}

	private static projectBoardCard(card: BoardCardType): unknown {
		return {
			boardType: card.boardType,
			card: Projections.projectCardSummary(card.card),
			cmcOverride: card.cmcOverride,
			colorIdentityOverride: card.colorIdentityOverride,
			excludedFromColor: card.excludedFromColor,
			finish: card.finish,
			isAlter: card.isAlter,
			isCompanion: card.isCompanion,
			isFoil: card.isFoil,
			isProxy: card.isProxy,
			manaCostOverride: card.manaCostOverride,
			quantity: card.quantity,
			useCmcOverride: card.useCmcOverride,
			useColorIdentityOverride: card.useColorIdentityOverride,
			useManaCostOverride: card.useManaCostOverride,
			usePrimaryTypeOverride: card.usePrimaryTypeOverride,
		};
	}

	private static projectCardEditionResult(result: {
		card: CardType;
		finish: string;
		isAlter: boolean;
		isFoil: boolean;
		isProxy: boolean;
	}): unknown {
		return {
			card: Projections.projectCardSummary(result.card),
			finish: result.finish,
			isAlter: result.isAlter,
			isFoil: result.isFoil,
			isProxy: result.isProxy,
		};
	}

	private static projectCardMutation(result: DeckCardMutationType): unknown {
		return {
			autoBracket: result.autoBracket,
			card: this.projectBoardCard(result.card),
			tags: result.tags,
		};
	}

	private static projectMoveResult(result: DeckCardMoveType): unknown {
		return {
			autoBracket: result.autoBracket,
			bracket: result.bracket,
			companionIsMissing: result.companionIsMissing,
			destinationQuantity: result.destinationQuantity,
			sourceDeckCard:
				result.sourceDeckCard === undefined || result.sourceDeckCard === null
					? result.sourceDeckCard
					: this.projectBoardCard(result.sourceDeckCard),
			sourceQuantity: result.sourceQuantity,
			targetDeckCard:
				result.targetDeckCard === undefined || result.targetDeckCard === null
					? result.targetDeckCard
					: this.projectBoardCard(result.targetDeckCard),
			tokens:
				result.tokens === undefined || result.tokens === null
					? result.tokens
					: result.tokens.map(token => Projections.projectCardSummary(token)),
		};
	}
}

export default AuthDeckCardTools;
