import type {
	BoardCardType,
	CardType,
	DeckCardMoveType,
	DeckCardMutationType,
	default as MoxfieldApi,
	PrintCardType,
} from '@lib/moxfield-api';
import DeckCardAddOptionsSchema from '@lib/schemas/input/decks/deck-card-add-options.schema';
import DeckCardEditionOptionsSchema from '@lib/schemas/input/decks/deck-card-edition-options.schema';
import DeckCardUpdateOptionsSchema from '@lib/schemas/input/decks/deck-card-update-options.schema';
import DeckCheapestOptionsSchema from '@lib/schemas/input/decks/deck-cheapest-options.schema';
import DeckCommandersOptionsSchema from '@lib/schemas/input/decks/deck-commanders-options.schema';
import { quantity as QuantitySchema } from '@lib/schemas/input/internal';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { boardTypeSchema, colorIdentitySchema, deckReferenceSchema, finishSchema } from './schemas';

const cardIdField = z.string().trim().min(1).describe('Printing id of the board card.');
const uniqueCardIdField = z.string().trim().min(1).describe('Unique card id (uniqueCardId).');

const movePrintingDataSchema = z
	.array(z.record(z.string(), z.unknown()))
	.optional()
	.describe('PrintCardType entries from the board card response.');

const cardAddSchema = DeckCardAddOptionsSchema.extend({
	board: boardTypeSchema.describe('Target board.'),
	deck: deckReferenceSchema,
});

const updateCardSchema = DeckCardUpdateOptionsSchema.extend({
	board: boardTypeSchema.describe('Board that holds the card.'),
	cardId: cardIdField,
	deck: deckReferenceSchema,
});
type UpdateCardInput = z.infer<typeof updateCardSchema>;

const moveCardSchema = z.object({
	cardId: cardIdField,
	deck: deckReferenceSchema,
	quantity: QuantitySchema.describe('Copies to move; the rest stay on the source board.'),
	source: boardTypeSchema.describe('Source board.'),
	sourcePrintingData: movePrintingDataSchema,
	target: boardTypeSchema.describe('Target board.'),
	targetPrintingData: movePrintingDataSchema,
});

const commandersOptionsSchema = DeckCommandersOptionsSchema.extend({ deck: deckReferenceSchema });
const editionOptionsSchema = DeckCardEditionOptionsSchema.extend({
	cardId: cardIdField,
	deck: deckReferenceSchema,
});
const useCheapestSchema = DeckCheapestOptionsSchema.extend({ deck: deckReferenceSchema });
const useCheapestCardSchema = DeckCheapestOptionsSchema.extend({
	cardId: cardIdField,
	deck: deckReferenceSchema,
});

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
			inputSchema: cardAddSchema,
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
			inputSchema: moveCardSchema,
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
			inputSchema: commandersOptionsSchema,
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
			inputSchema: editionOptionsSchema,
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
			inputSchema: useCheapestSchema,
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
			inputSchema: useCheapestCardSchema,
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
				colors: z.infer<typeof colorIdentitySchema>[];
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
