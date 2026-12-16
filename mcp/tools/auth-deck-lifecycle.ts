import { Buffer } from 'node:buffer';

import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { BoardTypeType, DeckListType, default as MoxfieldApi } from '../../src';
import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { boardTypes, deckReferenceSchema, visibilitySchema } from './schemas';

const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const visibilityField = visibilitySchema.describe('Deck visibility.');
const importOptionsFields = {
	pricingProvider: z.string().optional().describe('Affiliate pricing provider.'),
	replaceAll: z.boolean().optional().describe('Replace every board instead of appending (default false).'),
	usePrefPrintings: z.boolean().optional().describe('Resolve preferred printings (default true).'),
};

const viewSettingsFields = {
	collectionStyle: z.string().describe('Collection style shown in the editor.'),
	foilMode: z.string().describe('Foil display mode.'),
	groupBy: z.string().describe('How cards are grouped.'),
	ignoreAuthorOverrides: z.boolean().describe('Ignore author view overrides.'),
	sortBy: z.string().describe('Card sort order.'),
	useMana: z.boolean().describe('Show mana costs.'),
	usePrice: z.boolean().describe('Show prices.'),
	useSet: z.boolean().describe('Show set names.'),
	viewMode: z.string().describe('Editor layout mode.'),
};

const boardTextFields = {
	attractions: z.string().optional(),
	commanders: z.string().optional(),
	companions: z.string().optional(),
	contraptions: z.string().optional(),
	mainboard: z.string().optional(),
	maybeboard: z.string().optional(),
	partners: z.string().optional(),
	planes: z.string().optional(),
	schemes: z.string().optional(),
	sideboard: z.string().optional(),
	signatureSpells: z.string().optional(),
	stickers: z.string().optional(),
	tokens: z.string().optional(),
} as const satisfies Record<(typeof boardTypes)[number], z.ZodOptional<z.ZodString>>;

const tagListSchema = z.array(z.string()).describe('Tags to store; an empty list clears them.');
const deckViewSettingsSchema = z.object(viewSettingsFields);
type DeckViewSettingsInput = z.infer<typeof deckViewSettingsSchema>;

const deckCreateSchema = z.object({
	commanderCardId: z.string().optional().describe('Commander printing id.'),
	commanderSignatureSpellCardId: z.string().optional().describe('Commander signature spell printing id.'),
	deckFolderId: z.string().optional().describe('Folder that receives the deck.'),
	format: z.string().min(1).describe('Moxfield format identifier, for example commander.'),
	importText: z.string().optional().describe('Decklist text imported into the new deck.'),
	mainboard: z.string().optional().describe('Initial mainboard decklist text.'),
	maybeboard: z.string().optional().describe('Initial maybeboard decklist text.'),
	name: z.string().trim().min(1).describe('Deck name.'),
	partnerCardId: z.string().optional().describe('Partner printing id.'),
	partnerSignatureSpellCardId: z.string().optional().describe('Partner signature spell printing id.'),
	pricingProvider: z.string().optional().describe('Affiliate pricing provider.'),
	setId: z.string().optional().describe('Set id.'),
	sideboard: z.string().optional().describe('Initial sideboard decklist text.'),
	usePrefPrintings: z.boolean().optional().describe('Use preferred printings.'),
	visibility: visibilityField,
});
type DeckCreateInput = z.infer<typeof deckCreateSchema>;

const deckUpdateSchema = z.object({
	allowPrimerClone: z.boolean().optional().describe('Allow others to clone the primer.'),
	areCommentsEnabled: z.boolean().optional().describe('Enable deck comments.'),
	clearCommanders: z.boolean().optional().describe('Clear the commander board.'),
	deckFolderId: z.string().nullable().optional().describe('Folder id; null leaves the deck unfiled.'),
	description: z.string().describe('Deck description; empty string clears it.'),
	format: z.string().min(1).describe('Moxfield format identifier.'),
	hubs: z.array(z.string()).optional().describe('Hub names the deck belongs to.'),
	ignoreBrackets: z.boolean().optional().describe('Ignore the derived bracket.'),
	mainCardId: z.string().nullable().optional().describe('Thumbnail printing id; null clears it.'),
	mainCardIdIsBackFace: z.boolean().optional().describe('Show the back face of the thumbnail.'),
	name: z.string().trim().min(1).describe('Deck name.'),
	setId: z.string().nullable().optional().describe('Set id; null clears it.'),
	userBracket: z
		.number()
		.int()
		.min(1)
		.max(5)
		.nullable()
		.optional()
		.describe('Owner bracket, 1-5; null uses automatic.'),
	visibility: visibilityField,
});
type DeckUpdateInput = z.infer<typeof deckUpdateSchema>;

const saveBoardsSchema = z.object({
	allowMultiplePrintings: z.boolean().optional().describe('Allow resolving a card to several printings.'),
	boards: z.object(boardTextFields).describe('Decklist text keyed by board; empty string clears that board.'),
	ignoreFlavorNames: z.boolean().optional().describe('Ignore flavor names when resolving lines.'),
	pricingProvider: z.string().optional().describe('Affiliate pricing provider (default cardMarket).'),
	usePrefPrintings: z.boolean().optional().describe('Resolve preferred printings (default true).'),
});
type SaveBoardsInput = z.infer<typeof saveBoardsSchema>;

class AuthDeckLifecycleTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			description: 'Create a deck in the signed-in account with optional initial decklist text and commander.',
			handler: async (input: DeckCreateInput) => {
				AuthGuard.require(hasAuth, 'create_deck');

				return this.compactDeck(await api.decks.create(input));
			},
			inputSchema: deckCreateSchema,
			name: 'create_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Clone a public deck into the signed-in account with a new name.',
			handler: async (input: {
				includePrimer?: boolean | undefined;
				includeTags?: boolean | undefined;
				name: string;
				publicId: string;
			}) => {
				AuthGuard.require(hasAuth, 'clone_deck');

				return await api.decks.clone(input.publicId, {
					includePrimer: input.includePrimer,
					includeTags: input.includeTags,
					name: input.name,
				});
			},
			inputSchema: z.object({
				includePrimer: z.boolean().optional().describe('Copy the primer into the clone.'),
				includeTags: z.boolean().optional().describe('Copy author tags into the clone.'),
				name: z.string().trim().min(1).describe('Name of the clone.'),
				publicId: z.string().trim().min(1).describe('Public id of the source deck.'),
			}),
			name: 'clone_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Import decklist text into an existing deck, optionally replacing all boards.',
			handler: async (input: {
				importText: string;
				internalId: string;
				pricingProvider?: string | undefined;
				replaceAll?: boolean | undefined;
				usePrefPrintings?: boolean | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'import_deck_text');
				const { importText, internalId, ...options } = input;

				return this.compactDeck(await api.decks.importText(internalId, importText, options));
			},
			inputSchema: z.object({
				...importOptionsFields,
				importText: z.string().min(1).describe('Decklist text, one card per line.'),
				internalId: z.string().trim().min(1).describe('Internal deck id.'),
			}),
			name: 'import_deck_text',
		});

		ToolRegistrar.register(server, {
			description: 'Import a base64-encoded decklist file into an existing deck (multipart upload).',
			handler: async (input: {
				contentBase64: string;
				filename: string;
				internalId: string;
				pricingProvider?: string | undefined;
				replaceAll?: boolean | undefined;
				usePrefPrintings?: boolean | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'import_deck_file');
				const file = this.decodeBase64File(input.contentBase64, input.filename);
				const options = {
					pricingProvider: input.pricingProvider,
					replaceAll: input.replaceAll,
					usePrefPrintings: input.usePrefPrintings,
				};

				return this.compactDeck(await api.decks.importFile(input.internalId, file, options));
			},
			inputSchema: z.object({
				...importOptionsFields,
				contentBase64: z.string().min(1).describe('Base64 content of the decklist file.'),
				filename: z.string().trim().min(1).describe('Filename for the uploaded file.'),
				internalId: z.string().trim().min(1).describe('Internal deck id.'),
			}),
			name: 'import_deck_file',
		});

		ToolRegistrar.register(server, {
			description: 'Write the primer markdown of a deck; an empty string clears it.',
			handler: async (input: { content: string; deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'set_deck_primer');
				await api.decks.setPrimer(input.deck, input.content);

				return { success: true };
			},
			inputSchema: z.object({
				content: z.string().describe('Primer markdown; empty clears it.'),
				deck: deckReferenceSchema,
			}),
			name: 'set_deck_primer',
		});

		ToolRegistrar.register(server, {
			description: 'Set the Commander bracket or ignore flags for a deck.',
			handler: async (input: {
				deck: z.infer<typeof deckReferenceSchema>;
				ignoreBrackets?: boolean | undefined;
				userBracket?: number | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'set_deck_bracket');

				return await api.decks.setBracket(input.deck, {
					ignoreBrackets: input.ignoreBrackets,
					userBracket: input.userBracket,
				});
			},
			inputSchema: z.object({
				deck: deckReferenceSchema,
				ignoreBrackets: z.boolean().optional().describe('Ignore the derived bracket.'),
				userBracket: z.number().int().min(1).max(5).optional().describe('Owner bracket, 1-5.'),
			}),
			name: 'set_deck_bracket',
		});

		ToolRegistrar.register(server, {
			description: 'Replace all tags of one board card; tags use Moxfield #deck and #!global syntax.',
			handler: async (input: { cardId: string; deck: z.infer<typeof deckReferenceSchema>; tags: string[] }) => {
				AuthGuard.require(hasAuth, 'set_card_tags');

				return await api.decks.setCardTags(input.deck, input.cardId, input.tags);
			},
			inputSchema: z.object({
				cardId: z.string().trim().min(1).describe('Printing id of the board card.'),
				deck: deckReferenceSchema,
				tags: tagListSchema,
			}),
			name: 'set_card_tags',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description:
				'Delete one deck from the signed-in account by internal id. This cannot be undone through the API.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'delete_deck');
				await api.decks.delete(input.internalId);

				return { deleted: input.internalId, success: true };
			},
			inputSchema: z.object({
				internalId: z.string().trim().min(1).describe('Internal deck id.'),
			}),
			name: 'delete_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Update deck settings (name, format, description, visibility, hubs and related fields).',
			handler: async (input: DeckUpdateInput & { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'update_deck');
				const { deck, ...options } = input;

				return await api.decks.update(deck, options);
			},
			inputSchema: deckUpdateSchema.extend({ deck: deckReferenceSchema }),
			name: 'update_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Change the visibility of a deck (unlisted, private, public).',
			handler: async (input: {
				deck: z.infer<typeof deckReferenceSchema>;
				visibility: 'deleted' | 'private' | 'public' | 'unlisted';
			}) => {
				AuthGuard.require(hasAuth, 'set_deck_visibility');
				await api.decks.setVisibility(input.deck, input.visibility);

				return { success: true, visibility: input.visibility };
			},
			inputSchema: z.object({
				deck: deckReferenceSchema,
				visibility: visibilityField,
			}),
			name: 'set_deck_visibility',
		});

		ToolRegistrar.register(server, {
			description: 'Replace every board with decklist text using the bulk edit endpoint.',
			handler: async (input: SaveBoardsInput & { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'save_deck_boards');
				const { boards, deck, ...rest } = input;
				const definedBoards = Object.fromEntries(
					Object.entries(boards).filter(([, value]) => value !== undefined)
				) as Partial<Record<BoardTypeType, string>>;

				return this.compactDeck(await api.decks.saveBoards(deck, { ...rest, boards: definedBoards }));
			},
			inputSchema: saveBoardsSchema.extend({ deck: deckReferenceSchema }),
			name: 'save_deck_boards',
		});

		ToolRegistrar.register(server, {
			description: 'Save the default view settings of a deck.',
			handler: async (input: DeckViewSettingsInput & { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'set_deck_view_settings');
				const { deck, ...options } = input;
				await api.decks.setViewSettings(deck, options);

				return { success: true };
			},
			inputSchema: deckViewSettingsSchema.extend({ deck: deckReferenceSchema }),
			name: 'set_deck_view_settings',
		});

		ToolRegistrar.register(server, {
			description: 'Reset the default view settings of a deck.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'reset_deck_view_settings');
				await api.decks.resetViewSettings(input.deck);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema }),
			name: 'reset_deck_view_settings',
		});

		ToolRegistrar.register(server, {
			description: 'Save the signed-in viewer own view settings for a deck.',
			handler: async (input: DeckViewSettingsInput & { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'set_my_deck_view_settings');
				const { deck, ...options } = input;
				await api.decks.setMyViewSettings(deck, options);

				return { success: true };
			},
			inputSchema: deckViewSettingsSchema.extend({ deck: deckReferenceSchema }),
			name: 'set_my_deck_view_settings',
		});

		ToolRegistrar.register(server, {
			description: 'Reset the signed-in viewer own view settings for a deck.',
			handler: async (input: { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'reset_my_deck_view_settings');
				await api.decks.resetMyViewSettings(input.deck);

				return { success: true };
			},
			inputSchema: z.object({ deck: deckReferenceSchema }),
			name: 'reset_my_deck_view_settings',
		});
	}

	private static compactDeck(result: { deck?: DeckListType | null | undefined }): unknown {
		if (result.deck === undefined || result.deck === null) {
			return result;
		}

		return { ...result, deck: Projections.projectDeck(result.deck) };
	}

	private static decodeBase64File(contentBase64: string, filename: string): File {
		const normalized = contentBase64.replaceAll(/\s+/g, '');
		if (normalized.length % 4 !== 0 || !BASE64_PATTERN.test(normalized)) {
			throw new TypeError('contentBase64 must be a valid base64 encoded file');
		}

		const bytes = Buffer.from(normalized, 'base64');

		return new File([bytes], filename, { type: 'text/plain' });
	}
}

export default AuthDeckLifecycleTools;
