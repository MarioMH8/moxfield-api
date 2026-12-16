import { Buffer } from 'node:buffer';

import type { DeckListType, DeckSummaryType, default as MoxfieldApi } from '@lib/moxfield-api';
import DeckBracketOptionsSchema from '@lib/schemas/input/decks/deck-bracket-options.schema';
import DeckCloneOptionsSchema from '@lib/schemas/input/decks/deck-clone-options.schema';
import DeckCreateOptionsSchema from '@lib/schemas/input/decks/deck-create-options.schema';
import DeckImportOptionsSchema from '@lib/schemas/input/decks/deck-import-options.schema';
import DeckSaveBoardsOptionsSchema from '@lib/schemas/input/decks/deck-save-boards-options.schema';
import DeckUpdateOptionsSchema from '@lib/schemas/input/decks/deck-update-options.schema';
import DeckViewSettingsOptionsSchema from '@lib/schemas/input/decks/deck-view-settings-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { deckReferenceSchema, internalIdField, publicIdField, visibilitySchema } from './schemas';

const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const visibilityField = visibilitySchema.describe('Deck visibility.');
const tagListSchema = z.array(z.string()).describe('Tags to store; an empty list clears them.');

const deckViewSettingsSchema = DeckViewSettingsOptionsSchema;
type DeckViewSettingsInput = z.infer<typeof deckViewSettingsSchema>;

const deckCreateSchema = DeckCreateOptionsSchema;
type DeckCreateInput = z.infer<typeof deckCreateSchema>;

const deckUpdateSchema = DeckUpdateOptionsSchema;
type DeckUpdateInput = z.infer<typeof deckUpdateSchema>;

const saveBoardsSchema = DeckSaveBoardsOptionsSchema;
type SaveBoardsInput = z.infer<typeof saveBoardsSchema>;

const cloneDeckSchema = DeckCloneOptionsSchema.extend({
	publicId: publicIdField.describe('Public id of the source deck, never its internal id.'),
});

const importTextSchema = DeckImportOptionsSchema.extend({
	importText: z.string().min(1).describe('Decklist text, one card per line.'),
	internalId: internalIdField,
});

const importFileSchema = DeckImportOptionsSchema.extend({
	contentBase64: z.string().min(1).describe('Base64 content of the decklist file.'),
	filename: z.string().trim().min(1).describe('Filename for the uploaded file.'),
	internalId: internalIdField,
});

const bracketOptionsSchema = DeckBracketOptionsSchema.extend({ deck: deckReferenceSchema });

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
			inputSchema: cloneDeckSchema,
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
			inputSchema: importTextSchema,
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
			inputSchema: importFileSchema,
			name: 'import_deck_file',
		});

		ToolRegistrar.register(server, {
			description:
				'Write the primer markdown of a deck using its handle (id, publicId and version); no separate enable flag is needed, and an empty string clears it. Read the deck or get_deck_primer again to verify hasPrimer and the new timestamp.',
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
			inputSchema: bracketOptionsSchema,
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
				'Delete one deck from the signed-in account by internal id (the `id` field from list_my_decks, never `publicId` or the public URL). Resolves the deck first and rejects ids outside the library. This cannot be undone through the API; pass dryRun=true to preview the target.',
			handler: async (input: { dryRun?: boolean | undefined; internalId: string }) => {
				AuthGuard.require(hasAuth, 'delete_deck');
				const deck = await this.findDeckForDelete(api, input.internalId);
				if (input.dryRun === true) {
					return { deck: Projections.projectDeckSummary(deck), dryRun: true, success: true };
				}
				await api.decks.delete(deck.id);

				return { deleted: deck.id, name: deck.name, success: true };
			},
			inputSchema: z.object({
				dryRun: z
					.boolean()
					.optional()
					.describe('Resolve and return the deck that would be deleted without deleting it.'),
				internalId: internalIdField,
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
				visibility: z.infer<typeof visibilitySchema>;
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
			description:
				'Replace every board with decklist text using the bulk edit endpoint. Pass the exact board keys and text shape returned by get_deck_bulk_edit; an empty string clears a board.',
			handler: async (input: SaveBoardsInput & { deck: z.infer<typeof deckReferenceSchema> }) => {
				AuthGuard.require(hasAuth, 'save_deck_boards');
				const { boards, deck, ...rest } = input;

				return this.compactDeck(await api.decks.saveBoards(deck, { ...rest, boards }));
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

	private static async findDeckForDelete(api: MoxfieldApi, internalId: string): Promise<DeckSummaryType> {
		const overview = await api.decks.list();
		const target = overview.decks.find(deck => deck.id === internalId);
		if (target !== undefined) {
			return target;
		}
		const publicMatch = overview.decks.find(
			deck =>
				deck.publicId === internalId ||
				deck.publicUrl === internalId ||
				internalId.includes(`/decks/${deck.publicId}`)
		);
		if (publicMatch !== undefined) {
			throw new TypeError(
				`delete_deck expects the internal deck id (${publicMatch.id}) from list_my_decks, not the publicId (${publicMatch.publicId}) or its public URL.`
			);
		}

		throw new TypeError(`Deck ${internalId} was not found in the signed-in library.`);
	}
}

export default AuthDeckLifecycleTools;
