import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	AuthorType,
	BoardCardType,
	BoardTypeType,
	BookmarksType,
	CardTagNamesType,
	CardType,
	ColorIdentityType,
	DeckAuthorRequestsType,
	DeckBracketOptions,
	DeckBracketType,
	DeckBulkEditResultType,
	DeckBulkEditType,
	DeckCardAddOptions,
	DeckCardEditionOptions,
	DeckCardEditionResultType,
	DeckCardFinishResultType,
	DeckCardMoveOptions,
	DeckCardMoveType,
	DeckCardMutationType,
	DeckCardPrintingData,
	DeckCardRemovalType,
	DeckCardUpdateOptions,
	DeckCardUpdateResultType,
	DeckCheapestOptions,
	DeckCloneOptions,
	DeckCloneResultType,
	DeckCommandersOptions,
	DeckCommandersType,
	DeckCommentType,
	DeckCreateOptions,
	DeckCreateType,
	DeckEdhrecOptions,
	DeckEdhrecType,
	DeckFolderListType,
	DeckFoldersOptions,
	DeckFolderType,
	DeckImportOptions,
	DeckImportType,
	DeckOverviewType,
	DeckReference,
	DeckRemotePreviewOptions,
	DeckRemotePreviewType,
	DeckSaveBoardsOptions,
	DeckSearchType,
	DeckUpdateOptions,
	DeckUpdateResultType,
	DeckViewerType,
	DeckViewSettingsOptions,
	FinishType,
	LibrarySearchOptions,
	LikeCountType,
	PersonalDeckSearchType,
	VisibilityType,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

const LIBRARY_SEARCH_PATH = {
	bookmarked: '/v1/decks/bookmarked/search',
	followed: '/v2/decks/followed/search',
	liked: '/v2/decks/liked/search',
	personal: '/v2/decks/personal/search',
} as const;

type LibrarySearchKind = keyof typeof LIBRARY_SEARCH_PATH;

/**
 * Every commander printing id `decks.setCommanders()` sends. An `undefined`
 * one is left out: a deck has a partner or an oathbreaker signature spell only
 * sometimes.
 */
const COMMANDER_ID_FIELDS = [
	'commanderCardId',
	'commanderSignatureSpellCardId',
	'partnerCardId',
	'partnerSignatureSpellCardId',
] as const;

/**
 * Every optional text field Moxfield accepts when it creates a deck. An
 * `undefined` one is left out of the payload instead of serialized as `null`,
 * which Moxfield rejects for the card ids.
 */
const CREATE_OPTIONAL_TEXT_FIELDS = [
	'commanderCardId',
	'partnerCardId',
	'commanderSignatureSpellCardId',
	'partnerSignatureSpellCardId',
	'importText',
	'mainboard',
	'sideboard',
	'maybeboard',
	'pricingProvider',
	'setId',
	'deckFolderId',
] as const;

/**
 * Route and contract of every board-card override toggle. The eight public
 * methods only differ by the kind and action they select here.
 */
const CARD_OVERRIDES = {
	cmcOverride: {
		set: { contract: 'decksSetCmcOverride', http: 'POST', method: 'setCmcOverride' },
		suffix: 'use-cmc-override',
		unset: { contract: 'decksUnsetCmcOverride', http: 'DELETE', method: 'unsetCmcOverride' },
		version: 'v2',
	},
	colorIdentityOverride: {
		set: { contract: 'decksSetColorIdentityOverride', http: 'PUT', method: 'setColorIdentityOverride' },
		suffix: 'color-id-override',
		unset: { contract: 'decksUnsetColorIdentityOverride', http: 'DELETE', method: 'unsetColorIdentityOverride' },
		version: 'v2',
	},
	manaCostOverride: {
		set: { contract: 'decksSetManaCostOverride', http: 'POST', method: 'setManaCostOverride' },
		suffix: 'use-mana-cost-override',
		unset: { contract: 'decksUnsetManaCostOverride', http: 'DELETE', method: 'unsetManaCostOverride' },
		version: 'v2',
	},
	primaryTypeOverride: {
		set: { contract: 'decksSetPrimaryTypeOverride', http: 'POST', method: 'setPrimaryTypeOverride' },
		suffix: 'use-primary-type-override',
		unset: { contract: 'decksUnsetPrimaryTypeOverride', http: 'DELETE', method: 'unsetPrimaryTypeOverride' },
		version: 'v1',
	},
} as const;

type CardOverrideKind = keyof typeof CARD_OVERRIDES;
type CardOverrideAction = 'set' | 'unset';

class DecksApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	private static addPricingProvider(payload: Record<string, unknown>, pricingProvider: string | undefined): void {
		const parsed = Input.optional(pricingProvider);
		if (parsed !== undefined) {
			payload['pricingProvider'] = parsed;
		}
	}

	/**
	 * Body of `decks.setBracket()`: only the fields the caller set travel, and
	 * a call without either is rejected before it reaches Moxfield.
	 */
	private static bracketPayload(options: DeckBracketOptions): Record<string, unknown> {
		const payload: Record<string, unknown> = {};
		if (options.userBracket !== undefined) {
			if (!Number.isSafeInteger(options.userBracket) || options.userBracket < 1 || options.userBracket > 5) {
				throw new RangeError('userBracket must be an integer between 1 and 5');
			}
			payload['userBracket'] = options.userBracket;
		}
		if (options.ignoreBrackets !== undefined) {
			payload['ignoreBrackets'] = options.ignoreBrackets;
		}
		if (Object.keys(payload).length === 0) {
			throw new TypeError('setBracket() needs userBracket or ignoreBrackets');
		}

		return payload;
	}

	/**
	 * Base path every card route of one deck shares.
	 */
	private static cardBase(deck: DeckReference, version: 'v1' | 'v2' = 'v2'): string {
		return `${API_BASE_URL}/${version}/decks/${Input.path(deck.id, 'id')}/cards`;
	}

	/**
	 * Path of one board of one deck, with both identifiers validated before
	 * they reach the route.
	 */
	private static cardPath(deck: DeckReference, board: BoardTypeType): string {
		return `${this.cardBase(deck)}/${Input.path(board, 'board')}`;
	}

	/**
	 * Body of `decks.setCardTags()`: every tag is a non-empty string, and the
	 * array travels whole, empty included, because Moxfield replaces the tags
	 * of the card with it.
	 */
	private static cardTagsPayload(tags: string[]): { tags: string[] } {
		if (!Array.isArray(tags) || tags.some(tag => typeof tag !== 'string' || tag.trim() === '')) {
			throw new TypeError('tags must be an array of non-empty strings');
		}

		return { tags };
	}

	/**
	 * Path of one card mutation, under `/v2` unless the endpoint lives in
	 * `/v1`: the card overrides are split between both versions, so the version
	 * is always explicit.
	 */
	private static cardUrl(deck: DeckReference, cardId: string, suffix: string, version: 'v1' | 'v2' = 'v2'): string {
		return `${this.cardBase(deck, version)}/${Input.path(cardId, 'cardId')}/${suffix}`;
	}

	private static createPayload(options: DeckCreateOptions): string {
		const payload: Record<string, unknown> = {
			format: Input.required(options.format, 'format'),
			name: Input.required(options.name, 'name'),
			visibility: Input.required(options.visibility, 'visibility'),
		};

		for (const field of CREATE_OPTIONAL_TEXT_FIELDS) {
			if (Input.optional(options[field]) !== undefined) {
				payload[field] = options[field];
			}
		}
		if (options.usePrefPrintings !== undefined) {
			payload['usePrefPrintings'] = options.usePrefPrintings;
		}

		return JSON.stringify(payload);
	}

	/**
	 * Body of `decks.update()`: the fields the deck settings form sends to
	 * `PUT /v2/decks/{id}`. The required four identify and configure the deck;
	 * the rest is only sent when the caller sets it.
	 */
	private static deckUpdatePayload(options: DeckUpdateOptions): Record<string, unknown> {
		const payload: Record<string, unknown> = {
			areCommentsEnabled: options.areCommentsEnabled ?? true,
			clearCommanders: options.clearCommanders ?? true,
			description: options.description,
			format: Input.required(options.format, 'format'),
			ignoreBrackets: options.ignoreBrackets ?? false,
			mainCardIdIsBackFace: options.mainCardIdIsBackFace ?? false,
			name: Input.required(options.name, 'name'),
			visibility: Input.required(options.visibility, 'visibility'),
		};
		if (options.mainCardId !== undefined) {
			payload['mainCardId'] = options.mainCardId;
		}
		if (options.allowPrimerClone !== undefined) {
			payload['allowPrimerClone'] = options.allowPrimerClone;
		}
		if (options.deckFolderId !== undefined) {
			payload['deckFolderId'] = options.deckFolderId;
		}
		if (options.hubs !== undefined) {
			if (
				!Array.isArray(options.hubs) ||
				options.hubs.some(hub => typeof hub !== 'string' || hub.trim() === '')
			) {
				throw new TypeError('hubs must be an array of non-empty strings');
			}
			payload['hubs'] = options.hubs.map(hub => hub.trim());
		}
		if (options.setId !== undefined) {
			payload['setId'] = options.setId;
		}
		if (options.userBracket !== undefined && options.userBracket !== null) {
			if (!Number.isSafeInteger(options.userBracket) || options.userBracket < 1 || options.userBracket > 5) {
				throw new RangeError('userBracket must be an integer between 1 and 5');
			}
			payload['userBracket'] = options.userBracket;
		}

		return payload;
	}

	/**
	 * Query of both import endpoints: the file endpoint reads its options from the
	 * query string, and `usePrefPrintings` is sent explicitly because Moxfield
	 * defaults it to off.
	 */
	private static importParameters(options: DeckImportOptions): URLSearchParams {
		const parameters = new URLSearchParams();
		Query.optional(parameters, 'pricingProvider', options.pricingProvider);
		if (options.replaceAll !== undefined) {
			parameters.set('replaceAll', String(options.replaceAll));
		}
		parameters.set('usePrefPrintings', String(options.usePrefPrintings ?? true));

		return parameters;
	}

	/**
	 * The card mutations carry the pair the deck editor uses for optimistic
	 * concurrency: `X-Public-Deck-ID` names the deck and `X-Deck-Version` the
	 * revision the change applies to. The version is the one of the deck the
	 * caller read, so a stale handle is rejected instead of overwriting a
	 * newer revision.
	 */
	private static mutationInit(deck: DeckReference, method: string, body?: unknown): RequestInit {
		const headers: Record<string, string> = {
			'X-Deck-Version': this.version(deck),
			'X-Public-Deck-ID': Input.required(deck.publicId, 'publicId'),
		};
		if (body === undefined) {
			return { headers, method };
		}
		headers['Content-Type'] = 'application/json';

		return { body: JSON.stringify(body), headers, method };
	}

	/**
	 * The printing breakdown of `decks.updateCard()`: only the fields the deck
	 * editor sends, with the ids and counts validated before reaching Moxfield.
	 */
	private static printingData(value: DeckCardPrintingData[]): Record<string, unknown>[] {
		if (!Array.isArray(value)) {
			throw new TypeError('printingData must be an array');
		}

		return value.map(entry => ({
			finish: entry.finish,
			id: Input.required(entry.id, 'printingData.id'),
			isAlter: entry.isAlter,
			isProxy: entry.isProxy,
			lang: entry.lang,
			quantity: this.quantity(entry.quantity, 'printingData.quantity'),
		}));
	}

	/**
	 * Moxfield caps a board card at 99 copies (the deck editor clamps it the
	 * same way), so a larger or non-integer count is a caller error, not a
	 * request Moxfield should answer.
	 */
	private static quantity(value: number, label: string): number {
		if (!Number.isSafeInteger(value) || value < 1 || value > 99) {
			throw new RangeError(`${label} must be an integer between 1 and 99`);
		}

		return value;
	}

	/**
	 * Body of `decks.saveBoards()`: every board key maps to decklist text and
	 * the flags choose how Moxfield resolves the lines. A call without a
	 * board is rejected instead of sending an empty edit.
	 */
	private static saveBoardsPayload(options: DeckSaveBoardsOptions): Record<string, unknown> {
		const boards: unknown = options.boards;
		if (boards === null || typeof boards !== 'object' || Array.isArray(boards)) {
			throw new TypeError('boards must be an object of decklist text per board');
		}
		const entries = Object.entries(boards as Record<string, unknown>);
		if (entries.length === 0) {
			throw new TypeError('boards must contain at least one board');
		}
		for (const [board, text] of entries) {
			if (typeof text !== 'string') {
				throw new TypeError(`boards.${board} must be a string`);
			}
		}

		return {
			allowMultiplePrintings: options.allowMultiplePrintings ?? false,
			boards,
			ignoreFlavorNames: options.ignoreFlavorNames ?? false,
			pricingProvider: Input.optional(options.pricingProvider) ?? 'cardMarket',
			usePrefPrintings: options.usePrefPrintings ?? true,
		};
	}

	/**
	 * Body of `decks.updateCard()`: the new quantity, the optional finish and
	 * the per-printing breakdown Moxfield reads when a deck allows multiple
	 * printings of one card.
	 */
	private static updatePayload(options: DeckCardUpdateOptions): Record<string, unknown> {
		const payload: Record<string, unknown> = {
			quantity: this.quantity(options.quantity, 'quantity'),
		};
		if (options.finish !== undefined) {
			payload['finish'] = options.finish;
		}
		if (options.printingData !== undefined) {
			payload['printingData'] = this.printingData(options.printingData);
		}

		return payload;
	}

	/**
	 * The revision Moxfield compares against, as the header value: a
	 * non-negative integer (a freshly created deck starts at `0`), so a deck
	 * handle read from anywhere else cannot send garbage.
	 */
	private static version(deck: DeckReference): string {
		if (!Number.isSafeInteger(deck.version) || deck.version < 0) {
			throw new RangeError('version must be a non-negative integer');
		}

		return String(deck.version);
	}

	/**
	 * Body of the four view-settings calls: Moxfield reads the nine keys the
	 * deck editor sends and replaces the stored settings with them. A missing
	 * or mistyped key is rejected before the request, because the endpoint
	 * would otherwise store a partial view.
	 */
	private static viewSettingsPayload(options: DeckViewSettingsOptions): Record<string, unknown> {
		const raw: unknown = options;
		if (raw === null || typeof raw !== 'object') {
			throw new TypeError('viewSettings options are required');
		}
		const values = options as unknown as Record<string, unknown>;
		const strings = ['collectionStyle', 'foilMode', 'groupBy', 'sortBy', 'viewMode'] as const;
		const booleans = ['ignoreAuthorOverrides', 'useMana', 'usePrice', 'useSet'] as const;
		for (const key of strings) {
			if (typeof values[key] !== 'string') {
				throw new TypeError(`viewSettings.${key} must be a string`);
			}
		}
		for (const key of booleans) {
			if (typeof values[key] !== 'boolean') {
				throw new TypeError(`viewSettings.${key} must be a boolean`);
			}
		}

		return {
			collectionStyle: values['collectionStyle'],
			foilMode: values['foilMode'],
			groupBy: values['groupBy'],
			ignoreAuthorOverrides: values['ignoreAuthorOverrides'],
			sortBy: values['sortBy'],
			useMana: values['useMana'],
			usePrice: values['usePrice'],
			useSet: values['useSet'],
			viewMode: values['viewMode'],
		};
	}

	/**
	 * Accepts the pending co-author request of one deck
	 * (`POST /v2/decks/{id}/authors/requests/accept`). `internalId` is the
	 * internal `decks[].id`; a blank id is rejected before sending. Moxfield
	 * answers without a body, so call `authorRequests()` again to refresh the
	 * inbox.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async acceptAuthorRequest(internalId: string): Promise<void> {
		this.requireSession('acceptAuthorRequest');
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksAcceptAuthorRequest', { internalId });

		await this.reader.empty(
			'decksAcceptAuthorRequest',
			`${API_BASE_URL}/v2/decks/${path}/authors/requests/accept`,
			{ method: 'POST' }
		);
	}

	/**
	 * Adds copies of one card to a board of a deck
	 * (`POST /v2/decks/{id}/cards/{board}`). `deck` is the handle
	 * `deckList.findById()` returns: its internal `id` goes in the path while
	 * `publicId` and `version` travel as `X-Public-Deck-ID` and
	 * `X-Deck-Version`. The answer carries the new board card under `card`,
	 * the bracket Moxfield recalculated and the passive maps the deck editor
	 * keeps next to it.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async addCard(
		deck: DeckReference,
		board: BoardTypeType,
		options: DeckCardAddOptions
	): Promise<DeckCardMutationType> {
		this.requireSession('addCard');

		const payload: Record<string, unknown> = {
			cardId: Input.required(options.cardId, 'cardId'),
			quantity: DecksApi.quantity(options.quantity, 'quantity'),
		};
		if (options.finish !== undefined) {
			payload['finish'] = options.finish;
		}
		if (options.usePrefPrinting !== undefined) {
			payload['usePrefPrinting'] = options.usePrefPrinting;
		}
		const path = DecksApi.cardPath(deck, board);
		const init = DecksApi.mutationInit(deck, 'POST', payload);
		this.reader.validateInput('decksAddCard', { board, deck, options });

		return this.reader.json('decksAddCard', path, init);
	}

	/**
	 * Adds a comment to one public deck
	 * (`POST /v1/decks/all/{publicId}/comments`). `publicId` is the id in the
	 * deck URL; the text is trimmed and required, and the answer is the new
	 * comment. Needs `auth`; without a session it throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async addComment(publicId: string, text: string): Promise<DeckCommentType> {
		this.requireSession('addComment');
		const path = Input.path(publicId, 'publicId');
		const body = JSON.stringify({ text: Input.required(text, 'text') });
		this.reader.validateInput('decksAddComment', { publicId, text });

		return this.reader.json('decksAddComment', `${API_BASE_URL}/v1/decks/all/${path}/comments`, {
			body,
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Adds a deck to one folder
	 * (`POST /v1/deck-folders/{folderId}/decks/{deckId}`). `folderId` is the
	 * folder `id` from `decks.folders()` and `deckId` the internal deck id from
	 * `decks.list()`. Moxfield answers without a body, so read the library
	 * again to see the deck in its folder.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async addDeckToFolder(folderId: string, deckId: string): Promise<void> {
		this.requireSession('addDeckToFolder');
		const path = `${API_BASE_URL}/v1/deck-folders/${Input.path(folderId, 'folderId')}/decks/${Input.path(deckId, 'deckId')}`;
		this.reader.validateInput('decksAddDeckToFolder', { deckId, folderId });

		await this.reader.empty('decksAddDeckToFolder', path, { method: 'POST' });
	}

	/**
	 * Lets the other authors edit the deck
	 * (`POST /v2/decks/{id}/authors-editing-opt-in`). The request sends the
	 * deck handle's `X-Public-Deck-ID` and `X-Deck-Version`; Moxfield answers
	 * without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async allowEditing(deck: DeckReference): Promise<void> {
		this.requireSession('allowEditing');
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/authors-editing-opt-in`;
		const init = DecksApi.mutationInit(deck, 'POST');
		this.reader.validateInput('decksAllowEditing', { deck });

		await this.reader.empty('decksAllowEditing', path, init);
	}

	/**
	 * Lists the pending co-author requests of the signed-in account
	 * (`GET /v2/decks/author-requests`). Each item carries the `deck` and the
	 * `user` who asked to become an author.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async authorRequests(): Promise<DeckAuthorRequestsType> {
		return this.reader.json('decksAuthorRequests', `${API_BASE_URL}/v2/decks/author-requests`, {
			method: 'GET',
		});
	}

	/**
	 * Bookmarks one deck (`POST /v1/deck-bookmarks/{id}`). `internalId` is the
	 * internal `decks[].id` from `decks.list()`; a blank id is rejected before
	 * sending. Moxfield answers without a body, so read the viewer state again
	 * to see `isBookmarked`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async bookmark(internalId: string): Promise<void> {
		this.requireSession('bookmark');
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksBookmark', { internalId });

		await this.reader.empty('decksBookmark', `${API_BASE_URL}/v1/deck-bookmarks/${path}`, { method: 'POST' });
	}

	/**
	 * Lists the bookmark lists (Moxfield calls them "lists") that contain one
	 * deck (`GET /v2/decks/all/{internalId}/bookmarks`), one page at a time.
	 * `internalId` is the internal `decks[].id` from `decks.list()`, not
	 * `decks[].publicId`.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async bookmarks(internalId: string): Promise<BookmarksType> {
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksBookmarks', { internalId });

		return this.reader.json('decksBookmarks', `${API_BASE_URL}/v2/decks/all/${path}/bookmarks`, { method: 'GET' });
	}

	/**
	 * Reads the bulk edit view of one deck (`GET /v2/decks/{publicId}/bulk-edit`).
	 * `boards` maps each board type to its decklist text, exactly what the bulk
	 * edit textarea shows, and the flags choose how the editor resolves
	 * printings. Moxfield omits the commander and partner boards from `boards`
	 * even when deck counts include them. `publicId` is `decks[].publicId` from
	 * `decks.list()`, not the internal `id`.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async bulkEdit(publicId: string): Promise<DeckBulkEditType> {
		const path = Input.path(publicId, 'publicId');
		this.reader.validateInput('decksBulkEdit', { publicId });

		return this.reader.json('decksBulkEdit', `${API_BASE_URL}/v2/decks/${path}/bulk-edit`, { method: 'GET' });
	}

	/**
	 * Clones a public deck into the signed-in account
	 * (`POST /v2/decks/{publicId}/clone`). `publicId` is the id in the deck
	 * URL, the same one `deckList.findById()` takes, and the clone gets the
	 * `name` the caller passes. The answer carries the new deck's internal
	 * `id` and `publicId`, so `deckList.findById(clone.publicId)` reads it.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async clone(publicId: string, options: DeckCloneOptions): Promise<DeckCloneResultType> {
		this.requireSession('clone');
		const path = Input.path(publicId, 'publicId');
		const body = JSON.stringify({
			includePrimer: options.includePrimer ?? false,
			includeTags: options.includeTags ?? false,
			name: Input.required(options.name, 'name'),
		});
		this.reader.validateInput('decksClone', { options, publicId });

		return this.reader.json('decksClone', `${API_BASE_URL}/v2/decks/${path}/clone`, {
			body,
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Creates a deck for the signed-in account (`POST /v3/decks`) and reports
	 * the id of the new deck, how many cards it imported and the lines it could
	 * not resolve. The body mirrors the deck editor: the required `name`,
	 * `format` and `visibility`, plus the commander, folders, pricing provider
	 * and the initial decklist text. Optional fields left `undefined` are not
	 * sent at all.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async create(options: DeckCreateOptions): Promise<DeckCreateType> {
		this.requireSession('create');
		const body = DecksApi.createPayload(options);
		this.reader.validateInput('decksCreate', { options });

		return this.reader.json('decksCreate', `${API_BASE_URL}/v3/decks`, {
			body,
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Creates a deck folder (`POST /v1/deck-folders`). `name` is the full path
	 * (`Commander/Precons` for a nested folder); Moxfield returns the folder it
	 * created. Needs `auth`; without a session it throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async createFolder(name: string): Promise<DeckFolderType> {
		this.requireSession('createFolder');
		const body = JSON.stringify({ name: Input.required(name, 'name') });
		this.reader.validateInput('decksCreateFolder', { name });

		return this.reader.json('decksCreateFolder', `${API_BASE_URL}/v1/deck-folders`, {
			body,
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Deletes one deck of the signed-in account (`DELETE /v1/decks/{id}`).
	 * `internalId` is the internal `decks[].id` from `decks.list()`, and a
	 * blank id is rejected before sending. Moxfield answers without a body, so
	 * list the library again to see the deletion.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async delete(internalId: string): Promise<void> {
		this.requireSession('delete');
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksDelete', { internalId });

		await this.reader.empty('decksDelete', `${API_BASE_URL}/v1/decks/${path}`, { method: 'DELETE' });
	}

	/**
	 * Deletes a deck folder (`DELETE /v1/deck-folders/{id}`). A blank id is
	 * rejected before sending; Moxfield answers without a body, so read the
	 * library again to see the remaining folders.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async deleteFolder(folderId: string): Promise<void> {
		this.requireSession('deleteFolder');
		const path = Input.path(folderId, 'folderId');
		this.reader.validateInput('decksDeleteFolder', { folderId });

		await this.reader.empty('decksDeleteFolder', `${API_BASE_URL}/v1/deck-folders/${path}`, { method: 'DELETE' });
	}

	/**
	 * Reads the EDHREC recommendations for a Commander deck
	 * (`POST /v2/decks/{publicId}/edhrec`, or `/edhrec/for-user` when
	 * `options.forUser` is set). `publicDeckId` is the id in the deck URL and
	 * the endpoint works for any public deck, so it needs no session; Moxfield
	 * answers `400` for a deck without commanders. The answer lists the
	 * suggestions sorted by `score`, each with the card and the types it is
	 * grouped under.
	 */
	async edhrec(publicDeckId: string, options: DeckEdhrecOptions = {}): Promise<DeckEdhrecType> {
		const payload: Record<string, unknown> = {};
		if (options.excludeLands !== undefined) {
			payload['excludeLands'] = options.excludeLands;
		}
		DecksApi.addPricingProvider(payload, options.pricingProvider);

		const suffix = options.forUser === true ? '/edhrec/for-user' : '/edhrec';
		const path = `${API_BASE_URL}/v2/decks/${Input.path(publicDeckId, 'publicDeckId')}${suffix}`;
		this.reader.validateInput('decksEdhrec', { options, publicDeckId });

		return this.reader.json('decksEdhrec', path, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Leaves one card out of the deck's colour identity
	 * (`POST /v1/decks/{id}/colors/exclude/{uniqueCardId}`), so it stops
	 * counting towards the colour of the deck. `uniqueCardId` is the
	 * `uniqueCardId` of the board card, not its printing id. Moxfield answers
	 * without a body, so read the deck again to see the new colours.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async excludeColor(deck: DeckReference, uniqueCardId: string): Promise<void> {
		this.requireSession('excludeColor');
		const path = `${API_BASE_URL}/v1/decks/${Input.path(deck.id, 'id')}/colors/exclude/${Input.path(uniqueCardId, 'uniqueCardId')}`;
		const init = DecksApi.mutationInit(deck, 'POST');
		this.reader.validateInput('decksExcludeColor', { deck, uniqueCardId });

		await this.reader.empty('decksExcludeColor', path, init);
	}

	/**
	 * Lists one page of the folders of the signed-in user's deck library
	 * (`GET /v1/deck-folders`), with the same pagination metadata as the other
	 * paginated helpers.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`. `name` is the full path, so a nested
	 * folder reads `Commander/Precons`, exactly like `decks.list()` reports it
	 * on the deck.
	 */
	async folders(options: DeckFoldersOptions = {}): Promise<DeckFolderListType> {
		const parameters = new URLSearchParams();
		Query.optional(parameters, 'filter', options.filter);
		Pagination.append(parameters, options);

		const url = Query.withParameters(`${API_BASE_URL}/v1/deck-folders`, parameters);
		this.reader.validateInput('decksFolders', { options });

		return this.reader.json('decksFolders', url, { method: 'GET' });
	}

	/**
	 * Imports a decklist file (`.txt`, `.dek`, …) into an existing deck
	 * (`POST /v3/decks/{id}/import-file`). Unlike `importText()`, the body is
	 * `multipart/form-data` with the file under the `file` field, and the
	 * options travel as query parameters. `internalId` is the internal
	 * `decks[].id` from `decks.list()`, not the `publicId`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async importFile(internalId: string, file: Blob, options: DeckImportOptions = {}): Promise<DeckImportType> {
		this.requireSession('importFile');

		const form = new FormData();
		form.append('file', file, file instanceof File && file.name !== '' ? file.name : 'deck.txt');

		const url = Query.withParameters(
			`${API_BASE_URL}/v3/decks/${Input.path(internalId, 'internalId')}/import-file`,
			DecksApi.importParameters(options)
		);

		this.reader.validateInput('decksImportFile', { file, internalId, options });

		return this.reader.json('decksImportFile', url, { body: form, method: 'POST' });
	}

	/**
	 * Imports decklist text into an existing deck
	 * (`POST /v3/decks/{id}/import`): the same text the bulk edit textarea
	 * holds, one card per line. `internalId` is the internal `decks[].id` from
	 * `decks.list()`, not the `publicId`. The answer is the deck after the
	 * import, so the caller does not need a second read.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async importText(internalId: string, importText: string, options: DeckImportOptions = {}): Promise<DeckImportType> {
		this.requireSession('importText');
		Input.required(importText, 'importText');

		const payload: Record<string, unknown> = {
			importText,
			replaceAll: options.replaceAll ?? false,
			usePrefPrintings: options.usePrefPrintings ?? true,
		};
		DecksApi.addPricingProvider(payload, options.pricingProvider);
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksImportText', { importText, internalId, options });

		return this.reader.json('decksImportText', `${API_BASE_URL}/v3/decks/${path}/import`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Counts one card towards the deck's colour identity
	 * (`POST /v1/decks/{id}/colors/include/{uniqueCardId}`), undoing an
	 * exclusion. `uniqueCardId` is the `uniqueCardId` of the board card, not
	 * its printing id. Moxfield answers without a body, so read the deck again
	 * to see the new colours.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async includeColor(deck: DeckReference, uniqueCardId: string): Promise<void> {
		this.requireSession('includeColor');
		const path = `${API_BASE_URL}/v1/decks/${Input.path(deck.id, 'id')}/colors/include/${Input.path(uniqueCardId, 'uniqueCardId')}`;
		const init = DecksApi.mutationInit(deck, 'POST');
		this.reader.validateInput('decksIncludeColor', { deck, uniqueCardId });

		await this.reader.empty('decksIncludeColor', path, init);
	}

	/**
	 * Likes one public deck (`POST /v1/decks/all/{publicId}/like`). `publicId`
	 * is the id in the deck URL, the same one `deckList.findById()` takes. The
	 * answer is the new total of likes.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async like(publicId: string): Promise<LikeCountType> {
		this.requireSession('like');
		const path = Input.path(publicId, 'publicId');
		this.reader.validateInput('decksLike', { publicId });

		return this.reader.json('decksLike', `${API_BASE_URL}/v1/decks/all/${path}/like`, { method: 'POST' });
	}

	/**
	 * Fetches every deck in the signed-in user's library, including private and
	 * unlisted decks that an anonymous request cannot see.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`. The response also carries the pinned deck
	 * ids, which reference the internal `decks[].id`, not `decks[].publicId`.
	 */
	async list(): Promise<DeckOverviewType> {
		return this.reader.json('decksList', `${API_BASE_URL}/v3/decks`, { method: 'GET' });
	}

	/**
	 * Moves copies of one card from one board to another
	 * (`POST /v4/decks/{id}/{board}/cards/{cardId}/move-to/{targetBoard}`).
	 * `quantity` travels as a query parameter and the copies left behind stay
	 * on the source board. The answer carries the card as it is left on both
	 * boards, how many copies remain on the source one (`sourceQuantity`, zero
	 * when the move emptied it) and the bracket Moxfield recalculated.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async moveCard(
		deck: DeckReference,
		source: BoardTypeType,
		cardId: string,
		target: BoardTypeType,
		options: DeckCardMoveOptions
	): Promise<DeckCardMoveType> {
		this.requireSession('moveCard');

		const payload: Record<string, unknown> = {};
		if (options.sourcePrintingData !== undefined) {
			payload['sourcePrintingData'] = options.sourcePrintingData;
		}
		if (options.targetPrintingData !== undefined) {
			payload['targetPrintingData'] = options.targetPrintingData;
		}

		const path = `${API_BASE_URL}/v4/decks/${Input.path(deck.id, 'id')}/${Input.path(source, 'source')}`;
		const url = `${path}/cards/${Input.path(cardId, 'cardId')}/move-to/${Input.path(target, 'target')}`;
		const parameters = new URLSearchParams({ quantity: String(DecksApi.quantity(options.quantity, 'quantity')) });
		const init = DecksApi.mutationInit(deck, 'POST', payload);
		this.reader.validateInput('decksMoveCard', { cardId, deck, options, source, target });

		return this.reader.json('decksMoveCard', Query.withParameters(url, parameters), init);
	}

	/**
	 * Pins one deck of the signed-in account (`POST /decks/pins/{id}`).
	 * `internalId` is the internal `decks[].id` from `decks.list()`; a blank id
	 * is rejected before sending. Moxfield answers without a body, so list the
	 * library again to see the pinned order.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async pin(internalId: string): Promise<void> {
		this.requireSession('pin');
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksPin', { internalId });

		await this.reader.empty('decksPin', `${API_BASE_URL}/decks/pins/${path}`, { method: 'POST' });
	}

	/**
	 * Rejects the pending co-author request of one deck
	 * (`POST /v2/decks/{id}/authors/requests/reject`). `internalId` is the
	 * internal `decks[].id`; a blank id is rejected before sending. Moxfield
	 * answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async rejectAuthorRequest(internalId: string): Promise<void> {
		this.requireSession('rejectAuthorRequest');
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksRejectAuthorRequest', { internalId });

		await this.reader.empty(
			'decksRejectAuthorRequest',
			`${API_BASE_URL}/v2/decks/${path}/authors/requests/reject`,
			{ method: 'POST' }
		);
	}

	/**
	 * Previews a deck hosted on a site Moxfield can import from
	 * (`POST /v2/decks/remote-preview`), typically Archidekt. It reads the
	 * remote deck and returns its decklist text per board, its commander, the
	 * provider it came from and the lines Moxfield could not resolve; nothing
	 * is created, so it works without a session. Moxfield answers `400` for an
	 * unsupported host or a moxfield.com URL.
	 */
	async remotePreview(remoteUrl: string, options: DeckRemotePreviewOptions = {}): Promise<DeckRemotePreviewType> {
		const payload: Record<string, unknown> = { remoteUrl: Input.required(remoteUrl, 'remoteUrl') };
		DecksApi.addPricingProvider(payload, options.pricingProvider);
		this.reader.validateInput('decksRemotePreview', { options, remoteUrl });

		return this.reader.json('decksRemotePreview', `${API_BASE_URL}/v2/decks/remote-preview`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Removes one co-author from a deck
	 * (`DELETE /v2/decks/{id}/authors/{username}`). The request sends the deck
	 * handle's `X-Public-Deck-ID` and `X-Deck-Version`; Moxfield answers
	 * without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async removeAuthor(deck: DeckReference, username: string): Promise<void> {
		this.requireSession('removeAuthor');
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/authors/${Input.path(username, 'username')}`;
		const init = DecksApi.mutationInit(deck, 'DELETE');
		this.reader.validateInput('decksRemoveAuthor', { deck, username });

		await this.reader.empty('decksRemoveAuthor', path, init);
	}

	/**
	 * Removes one card from a board of a deck
	 * (`DELETE /v2/decks/{id}/cards/{board}/{cardId}`). `cardId` is the
	 * printing id the board card carries, not its `uniqueCardId`. The answer is
	 * only the bracket Moxfield recalculated, so a caller that needs the new
	 * decklist reads the deck again.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async removeCard(deck: DeckReference, board: BoardTypeType, cardId: string): Promise<DeckCardRemovalType> {
		this.requireSession('removeCard');
		const path = `${DecksApi.cardPath(deck, board)}/${Input.path(cardId, 'cardId')}`;
		const init = DecksApi.mutationInit(deck, 'DELETE');
		this.reader.validateInput('decksRemoveCard', { board, cardId, deck });

		return this.reader.json('decksRemoveCard', path, init);
	}

	/**
	 * Removes a deck from one folder
	 * (`DELETE /v1/deck-folders/{folderId}/decks/{deckId}`). `folderId` is the
	 * folder `id` and `deckId` the internal deck id. Moxfield answers without a
	 * body, so read the library again to see the change.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async removeDeckFromFolder(folderId: string, deckId: string): Promise<void> {
		this.requireSession('removeDeckFromFolder');
		const path = `${API_BASE_URL}/v1/deck-folders/${Input.path(folderId, 'folderId')}/decks/${Input.path(deckId, 'deckId')}`;
		this.reader.validateInput('decksRemoveDeckFromFolder', { deckId, folderId });

		await this.reader.empty('decksRemoveDeckFromFolder', path, { method: 'DELETE' });
	}

	/**
	 * Rewrites the order of the pinned decks (`PUT /decks/pins/order`). The
	 * body carries `{ deckIds }` with the internal ids from `decks.list()`.
	 * Every entry must be a non-empty string; Moxfield answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async reorderPins(deckIds: string[]): Promise<void> {
		this.requireSession('reorderPins');
		if (!Array.isArray(deckIds) || deckIds.some(id => typeof id !== 'string' || id.trim() === '')) {
			throw new TypeError('deckIds must be an array of non-empty strings');
		}

		this.reader.validateInput('decksReorderPins', { deckIds });
		await this.reader.empty('decksReorderPins', `${API_BASE_URL}/decks/pins/order`, {
			body: JSON.stringify({ deckIds: deckIds.map(id => id.trim()) }),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Sends a co-author request for one deck
	 * (`POST /v2/decks/{id}/authors/{username}/request`). The request sends the
	 * deck handle's `X-Public-Deck-ID` and `X-Deck-Version`; the answer is the
	 * `AuthorType` of the invited user. Needs `auth`; without a session it
	 * throws `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async requestAuthor(deck: DeckReference, username: string): Promise<AuthorType> {
		this.requireSession('requestAuthor');
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/authors/${Input.path(username, 'username')}/request`;
		const init = DecksApi.mutationInit(deck, 'POST');
		this.reader.validateInput('decksRequestAuthor', { deck, username });

		return this.reader.json('decksRequestAuthor', path, init);
	}

	/**
	 * Clears the signed-in viewer's view settings for one deck
	 * (`DELETE /v2/decks/{id}/view-settings`). Moxfield answers without a body,
	 * so read the deck again to see the view the author intended.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async resetMyViewSettings(deck: DeckReference): Promise<void> {
		this.requireSession('resetMyViewSettings');
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/view-settings`;
		const init = DecksApi.mutationInit(deck, 'DELETE');
		this.reader.validateInput('decksResetMyViewSettings', { deck });

		await this.reader.empty('decksResetMyViewSettings', path, init);
	}

	/**
	 * Clears the deck's saved view settings (`DELETE /v2/decks/all/{id}/view-settings`).
	 * Moxfield answers without a body, so read the deck again to see the
	 * defaults the deck now carries.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async resetViewSettings(deck: DeckReference): Promise<void> {
		this.requireSession('resetViewSettings');
		const path = `${API_BASE_URL}/v2/decks/all/${Input.path(deck.id, 'id')}/view-settings`;
		const init = DecksApi.mutationInit(deck, 'DELETE');
		this.reader.validateInput('decksResetViewSettings', { deck });

		await this.reader.empty('decksResetViewSettings', path, init);
	}

	/**
	 * Replaces every board of the deck with decklist text
	 * (`PUT /v3/decks/{publicId}/bulk-edit`). The request sends the deck
	 * handle's `X-Public-Deck-ID` and `X-Deck-Version`, and the answer says
	 * whether Moxfield applied the edit. Needs `auth`; without a session it
	 * throws `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async saveBoards(deck: DeckReference, options: DeckSaveBoardsOptions): Promise<DeckBulkEditResultType> {
		this.requireSession('saveBoards');
		const payload = DecksApi.saveBoardsPayload(options);
		const path = Input.path(deck.publicId, 'publicId');
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksSaveBoards', { deck, options });

		return this.reader.json('decksSaveBoards', `${API_BASE_URL}/v3/decks/${path}/bulk-edit`, init);
	}

	/**
	 * Runs the personal search of the decks the signed-in account bookmarked
	 * (`GET /v1/decks/bookmarked/search`). The result is a normal deck search
	 * page: the same items and the same pagination metadata.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchBookmarked(options: LibrarySearchOptions = {}): Promise<DeckSearchType> {
		const url = this.librarySearchUrl('bookmarked', options);
		this.reader.validateInput('decksSearchBookmarked', { options });

		return this.reader.json('decksSearchBookmarked', url, { method: 'GET' });
	}

	/**
	 * Runs the personal search of the decks the signed-in account follows
	 * (`GET /v2/decks/followed/search`). The result is a normal deck search
	 * page: the same items and the same pagination metadata.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchFollowed(options: LibrarySearchOptions = {}): Promise<DeckSearchType> {
		const url = this.librarySearchUrl('followed', options);
		this.reader.validateInput('decksSearchFollowed', { options });

		return this.reader.json('decksSearchFollowed', url, { method: 'GET' });
	}

	/**
	 * Runs the personal search of the decks the signed-in account liked
	 * (`GET /v2/decks/liked/search`). The result is a normal deck search page:
	 * the same items and the same pagination metadata.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchLiked(options: LibrarySearchOptions = {}): Promise<DeckSearchType> {
		const url = this.librarySearchUrl('liked', options);
		this.reader.validateInput('decksSearchLiked', { options });

		return this.reader.json('decksSearchLiked', url, { method: 'GET' });
	}

	/**
	 * Runs the personal search over the decks of the signed-in account
	 * (`GET /v2/decks/personal/search`). Unlike `decks.list()`, it is a search
	 * page; unlike the other personal searches, each item also carries the
	 * `folder` the deck lives in.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchPersonal(options: LibrarySearchOptions = {}): Promise<PersonalDeckSearchType> {
		const url = this.librarySearchUrl('personal', options);
		this.reader.validateInput('decksSearchPersonal', { options });

		return this.reader.json('decksSearchPersonal', url, { method: 'GET' });
	}

	/**
	 * Fixes the bracket of a deck (`PUT /v1/decks/{id}/bracket`). The payload
	 * carries the `userBracket` (1–5) and/or the `ignoreBrackets` flag the
	 * caller passes; a call with neither is rejected before sending the
	 * request. The answer is the bracket Moxfield recalculated, the bracket
	 * the deck carries and the ignore flag.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setBracket(deck: DeckReference, options: DeckBracketOptions): Promise<DeckBracketType> {
		this.requireSession('setBracket');
		const payload = DecksApi.bracketPayload(options);
		const path = `${API_BASE_URL}/v1/decks/${Input.path(deck.id, 'id')}/bracket`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksSetBracket', { deck, options });

		return this.reader.json('decksSetBracket', path, init);
	}

	/**
	 * Replaces the tags of one board card
	 * (`PUT /v2/decks/{id}/cards/{cardId}/tags`). Each tag travels as
	 * Moxfield stores it, `#tag` for a deck tag and `#!tag` for a global one;
	 * an empty list clears them all. The answer is the list of tags the card
	 * now carries.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setCardTags(deck: DeckReference, cardId: string, tags: string[]): Promise<CardTagNamesType> {
		this.requireSession('setCardTags');
		const payload = DecksApi.cardTagsPayload(tags);
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/cards/${Input.path(cardId, 'cardId')}/tags`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksSetCardTags', { cardId, deck, tags });

		return this.reader.json('decksSetCardTags', path, init);
	}

	/**
	 * Turns the CMC override of one card on
	 * (`POST /v2/decks/{id}/cards/{cardId}/use-cmc-override`). Needs `auth`; read
	 * the deck again after the empty answer.
	 */
	async setCmcOverride(deck: DeckReference, cardId: string): Promise<void> {
		await this.applyCardOverride(deck, cardId, 'cmcOverride', 'set');
	}

	/**
	 * Rewrites the colour identity override of one card and turns it on
	 * (`PUT /v2/decks/{id}/cards/{cardId}/color-id-override`). Needs `auth`; read
	 * the deck again after the empty answer.
	 */
	async setColorIdentityOverride(deck: DeckReference, cardId: string, colors: ColorIdentityType[]): Promise<void> {
		await this.applyCardOverride(
			deck,
			cardId,
			'colorIdentityOverride',
			'set',
			{ colorIdentityOverride: colors },
			{ colors }
		);
	}

	/**
	 * Replaces the commander board of a deck
	 * (`PUT /v4/decks/{id}/commanders`): the commander, its partner and the
	 * oathbreaker signature spells, all of them printing ids. The board is
	 * replaced, not patched, so at least one of `commanderCardId` and
	 * `partnerCardId` is required. The payload always asks Moxfield to remove
	 * the new commanders from the boards they were in
	 * (`removeNewFromOtherBoards`) and to return the old ones to the mainboard
	 * (`returnOldToMainboard`), which is what the deck editor does; it is not an
	 * option because a deck with the same card on two boards is not a state the
	 * editor can show. The answer is the deck in full under `deck`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setCommanders(deck: DeckReference, options: DeckCommandersOptions): Promise<DeckCommandersType> {
		this.requireSession('setCommanders');

		const payload: Record<string, unknown> = {
			removeNewFromOtherBoards: true,
			returnOldToMainboard: true,
		};
		for (const field of COMMANDER_ID_FIELDS) {
			const value = Input.optional(options[field]);
			if (value !== undefined) {
				payload[field] = value;
			}
		}
		if (payload['commanderCardId'] === undefined && payload['partnerCardId'] === undefined) {
			throw new TypeError('setCommanders() needs commanderCardId or partnerCardId');
		}
		const path = `${API_BASE_URL}/v4/decks/${Input.path(deck.id, 'id')}/commanders`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksSetCommanders', { deck, options });

		return this.reader.json('decksSetCommanders', path, init);
	}

	/**
	 * Fixes the companion of a deck (`PUT /v2/decks/{id}/cards/companions`).
	 * `cardId` is the printing id of the companion, which Moxfield also moves
	 * into the sideboard. The answer is the companion as a board card.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setCompanion(deck: DeckReference, cardId: string): Promise<BoardCardType> {
		this.requireSession('setCompanion');
		const body = { cardId: Input.required(cardId, 'cardId') };
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/cards/companions`;
		const init = DecksApi.mutationInit(deck, 'PUT', body);
		this.reader.validateInput('decksSetCompanion', { cardId, deck });

		return this.reader.json('decksSetCompanion', path, init);
	}

	/**
	 * Switches the printing of one board card to a new edition
	 * (`PUT /v2/decks/{id}/cards/{cardId}/edition`). `cardId` is the printing
	 * id of the board card and `newEditionCardId` the printing id of the new
	 * edition, not their `uniqueCardId`; the finish travels with it so the
	 * copies keep theirs. The answer carries the new printing and its flags.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setEdition(
		deck: DeckReference,
		cardId: string,
		options: DeckCardEditionOptions
	): Promise<DeckCardEditionResultType> {
		this.requireSession('setEdition');

		const payload: Record<string, unknown> = {
			newEditionCardId: Input.required(options.newEditionCardId, 'newEditionCardId'),
		};
		if (options.finish !== undefined) {
			payload['finish'] = options.finish;
		}
		if (options.isAlter !== undefined) {
			payload['isAlter'] = options.isAlter;
		}
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/cards/${Input.path(cardId, 'cardId')}/edition`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksSetEdition', { cardId, deck, options });

		return this.reader.json('decksSetEdition', path, init);
	}

	/**
	 * Changes the finish of one board card
	 * (`POST /v2/decks/{id}/cards/{cardId}/finish`). `cardId` is the printing
	 * id of the board card, not its `uniqueCardId`. The answer carries the new
	 * finish and its flags without a second request.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setFinish(deck: DeckReference, cardId: string, finish: FinishType): Promise<DeckCardFinishResultType> {
		this.requireSession('setFinish');
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/cards/${Input.path(cardId, 'cardId')}/finish`;
		const init = DecksApi.mutationInit(deck, 'POST', { finish });
		this.reader.validateInput('decksSetFinish', { cardId, deck, finish });

		return this.reader.json('decksSetFinish', path, init);
	}

	/**
	 * Turns the mana cost override of one card on
	 * (`POST /v2/decks/{id}/cards/{cardId}/use-mana-cost-override`). Needs `auth`;
	 * read the deck again after the empty answer.
	 */
	async setManaCostOverride(deck: DeckReference, cardId: string): Promise<void> {
		await this.applyCardOverride(deck, cardId, 'manaCostOverride', 'set');
	}

	/**
	 * Saves the signed-in viewer's own view settings for one deck
	 * (`PUT /v2/decks/{id}/view-settings`). The nine keys mirror the deck
	 * editor; the request sends the deck handle's `X-Public-Deck-ID` and
	 * `X-Deck-Version`, and Moxfield answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setMyViewSettings(deck: DeckReference, options: DeckViewSettingsOptions): Promise<void> {
		this.requireSession('setMyViewSettings');
		const payload = DecksApi.viewSettingsPayload(options);
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/view-settings`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksSetMyViewSettings', { deck, options });

		await this.reader.empty('decksSetMyViewSettings', path, init);
	}

	/**
	 * Turns the primary type override of one card on
	 * (`POST /v1/decks/{id}/cards/{cardId}/use-primary-type-override`). Needs
	 * `auth`; read the deck again after the empty answer.
	 */
	async setPrimaryTypeOverride(deck: DeckReference, cardId: string): Promise<void> {
		await this.applyCardOverride(deck, cardId, 'primaryTypeOverride', 'set');
	}

	/**
	 * Writes the primer of a deck (`PUT /v1/decks/{id}/primer`), the long-form
	 * markdown the deck page shows. `content` travels verbatim, including an
	 * empty string, which is how a primer is cleared. The request sends the
	 * deck handle's `X-Public-Deck-ID` and `X-Deck-Version`, and Moxfield
	 * answers without a body, so read the primer again to see its updated
	 * timestamp.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setPrimer(deck: DeckReference, content: string): Promise<void> {
		this.requireSession('setPrimer');
		if (typeof content !== 'string') {
			throw new TypeError('content must be a string');
		}
		const path = `${API_BASE_URL}/v1/decks/${Input.path(deck.id, 'id')}/primer`;
		const init = DecksApi.mutationInit(deck, 'PUT', { content });
		this.reader.validateInput('decksSetPrimer', { content, deck });

		await this.reader.empty('decksSetPrimer', path, init);
	}

	/**
	 * Saves the deck's default view settings (`PUT /v2/decks/all/{id}/view-settings`).
	 * The nine keys mirror the deck editor; the request sends the deck handle's
	 * `X-Public-Deck-ID` and `X-Deck-Version`, and Moxfield answers without a
	 * body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setViewSettings(deck: DeckReference, options: DeckViewSettingsOptions): Promise<void> {
		this.requireSession('setViewSettings');
		const payload = DecksApi.viewSettingsPayload(options);
		const path = `${API_BASE_URL}/v2/decks/all/${Input.path(deck.id, 'id')}/view-settings`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksSetViewSettings', { deck, options });

		await this.reader.empty('decksSetViewSettings', path, init);
	}

	/**
	 * Changes the visibility of one deck (`PUT /v2/decks/{id}/visibility`).
	 * The request sends the deck handle's `X-Public-Deck-ID` and
	 * `X-Deck-Version`; Moxfield answers without a body, so read the deck
	 * again to see its new visibility.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async setVisibility(deck: DeckReference, visibility: VisibilityType): Promise<void> {
		this.requireSession('setVisibility');
		const body = { visibility: Input.required(visibility, 'visibility') };
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/visibility`;
		const init = DecksApi.mutationInit(deck, 'PUT', body);
		this.reader.validateInput('decksSetVisibility', { deck, visibility });

		await this.reader.empty('decksSetVisibility', path, init);
	}

	/**
	 * Removes the bookmark from one deck (`DELETE /v1/deck-bookmarks/{id}`).
	 * `internalId` is the internal `decks[].id` from `decks.list()`; a blank id
	 * is rejected before sending. Moxfield answers without a body, so read the
	 * viewer state again to see `isBookmarked`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async unbookmark(internalId: string): Promise<void> {
		this.requireSession('unbookmark');
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksUnbookmark', { internalId });

		await this.reader.empty('decksUnbookmark', `${API_BASE_URL}/v1/deck-bookmarks/${path}`, { method: 'DELETE' });
	}

	/**
	 * Removes the like from one public deck
	 * (`POST /v1/decks/all/{publicId}/unlike`). The answer is the new total of
	 * likes.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async unlike(publicId: string): Promise<LikeCountType> {
		this.requireSession('unlike');
		const path = Input.path(publicId, 'publicId');
		this.reader.validateInput('decksUnlike', { publicId });

		return this.reader.json('decksUnlike', `${API_BASE_URL}/v1/decks/all/${path}/unlike`, { method: 'POST' });
	}

	/**
	 * Removes the pin from one deck (`DELETE /decks/pins/{id}`). `internalId`
	 * is the internal `decks[].id` from `decks.list()`; a blank id is rejected
	 * before sending. Moxfield answers without a body, so list the library
	 * again to see the pinned order.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async unpin(internalId: string): Promise<void> {
		this.requireSession('unpin');
		const path = Input.path(internalId, 'internalId');
		this.reader.validateInput('decksUnpin', { internalId });

		await this.reader.empty('decksUnpin', `${API_BASE_URL}/decks/pins/${path}`, { method: 'DELETE' });
	}

	/**
	 * Turns the CMC override of one card off
	 * (`DELETE /v2/decks/{id}/cards/{cardId}/use-cmc-override`). Needs `auth`; read
	 * the deck again after the empty answer.
	 */
	async unsetCmcOverride(deck: DeckReference, cardId: string): Promise<void> {
		await this.applyCardOverride(deck, cardId, 'cmcOverride', 'unset');
	}

	/**
	 * Clears the colour identity override of one card
	 * (`DELETE /v2/decks/{id}/cards/{cardId}/color-id-override`). Needs `auth`;
	 * read the deck again after the empty answer.
	 */
	async unsetColorIdentityOverride(deck: DeckReference, cardId: string): Promise<void> {
		await this.applyCardOverride(deck, cardId, 'colorIdentityOverride', 'unset');
	}

	/**
	 * Clears the companion of a deck
	 * (`DELETE /v2/decks/{id}/cards/companions`). Moxfield answers without a
	 * body and leaves the card in the sideboard, so a caller that needs the
	 * decklist reads the deck again.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async unsetCompanion(deck: DeckReference): Promise<void> {
		this.requireSession('unsetCompanion');
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/cards/companions`;
		const init = DecksApi.mutationInit(deck, 'DELETE');
		this.reader.validateInput('decksUnsetCompanion', { deck });

		await this.reader.empty('decksUnsetCompanion', path, init);
	}

	/**
	 * Turns the mana cost override of one card off
	 * (`DELETE /v2/decks/{id}/cards/{cardId}/use-mana-cost-override`). Needs
	 * `auth`; read the deck again after the empty answer.
	 */
	async unsetManaCostOverride(deck: DeckReference, cardId: string): Promise<void> {
		await this.applyCardOverride(deck, cardId, 'manaCostOverride', 'unset');
	}

	/**
	 * Turns the primary type override of one card off
	 * (`DELETE /v1/decks/{id}/cards/{cardId}/use-primary-type-override`). Needs
	 * `auth`; read the deck again after the empty answer.
	 */
	async unsetPrimaryTypeOverride(deck: DeckReference, cardId: string): Promise<void> {
		await this.applyCardOverride(deck, cardId, 'primaryTypeOverride', 'unset');
	}

	/**
	 * Updates the deck settings (`PUT /v2/decks/{id}`): name, format,
	 * description, visibility, hubs and the remaining fields the settings form
	 * sends. The request carries `X-Public-Deck-ID` and `X-Deck-Version` from
	 * the deck handle; the answer carries the recalculated bracket, the export
	 * id and the media links, not the whole deck, so read the deck again to
	 * see its new settings.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async update(deck: DeckReference, options: DeckUpdateOptions): Promise<DeckUpdateResultType> {
		this.requireSession('update');
		const payload = DecksApi.deckUpdatePayload(options);
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksUpdate', { deck, options });

		return this.reader.json('decksUpdate', path, init);
	}

	/**
	 * Updates one board card (`PUT /v2/decks/{id}/cards/{board}/{cardId}`): the
	 * new `quantity`, the optional `finish` and the per-printing
	 * `printingData` when the deck allows multiple printings. `cardId` is the
	 * printing id the board card carries, not its `uniqueCardId`. The answer
	 * carries the card's metadata under `card` and the recalculated bracket.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async updateCard(
		deck: DeckReference,
		board: BoardTypeType,
		cardId: string,
		options: DeckCardUpdateOptions
	): Promise<DeckCardUpdateResultType> {
		this.requireSession('updateCard');
		const payload = DecksApi.updatePayload(options);
		const path = `${DecksApi.cardPath(deck, board)}/${Input.path(cardId, 'cardId')}`;
		const init = DecksApi.mutationInit(deck, 'PUT', payload);
		this.reader.validateInput('decksUpdateCard', { board, cardId, deck, options });

		return this.reader.json('decksUpdateCard', path, init);
	}

	/**
	 * Renames one deck folder (`PUT /v1/deck-folders/{id}`). `name` is the full
	 * path, trimmed and required; Moxfield returns the updated folder. Needs
	 * `auth`; without a session it throws `UnauthenticatedMoxfieldError` before
	 * sending the request.
	 */
	async updateFolder(folderId: string, name: string): Promise<DeckFolderType> {
		this.requireSession('updateFolder');
		const path = Input.path(folderId, 'folderId');
		const body = JSON.stringify({ name: Input.required(name, 'name') });
		this.reader.validateInput('decksUpdateFolder', { folderId, name });

		return this.reader.json('decksUpdateFolder', `${API_BASE_URL}/v1/deck-folders/${path}`, {
			body,
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Repoints every card of the deck to its cheapest printing
	 * (`POST /v3/decks/{id}/use-cheapest`). `pricingProvider` picks the
	 * affiliate whose prices Moxfield compares; omitted, it uses its default.
	 * Moxfield answers without a body, so read the deck again to see the new
	 * printings.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async useCheapest(deck: DeckReference, options: DeckCheapestOptions = {}): Promise<void> {
		this.requireSession('useCheapest');

		const payload: Record<string, unknown> = {};
		DecksApi.addPricingProvider(payload, options.pricingProvider);
		const path = `${API_BASE_URL}/v3/decks/${Input.path(deck.id, 'id')}/use-cheapest`;
		const init = DecksApi.mutationInit(deck, 'POST', payload);
		this.reader.validateInput('decksUseCheapest', { deck, options });

		await this.reader.empty('decksUseCheapest', path, init);
	}

	/**
	 * Repoints one card of the deck to its cheapest printing
	 * (`POST /v2/decks/{id}/cards/{cardId}/use-cheapest`). The answer is the
	 * printing the card now carries, so the caller does not need a second read.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async useCheapestCard(deck: DeckReference, cardId: string, options: DeckCheapestOptions = {}): Promise<CardType> {
		this.requireSession('useCheapestCard');

		const payload: Record<string, unknown> = {};
		DecksApi.addPricingProvider(payload, options.pricingProvider);
		const path = `${API_BASE_URL}/v2/decks/${Input.path(deck.id, 'id')}/cards/${Input.path(cardId, 'cardId')}/use-cheapest`;
		const init = DecksApi.mutationInit(deck, 'POST', payload);
		this.reader.validateInput('decksUseCheapestCard', { cardId, deck, options });

		return this.reader.json('decksUseCheapestCard', path, init);
	}

	/**
	 * Repoints every card of the deck to the viewer's preferred printing
	 * (`POST /v3/decks/{id}/use-preferred`). Moxfield answers without a body,
	 * so read the deck again to see the new printings.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async usePreferred(deck: DeckReference): Promise<void> {
		this.requireSession('usePreferred');
		const path = `${API_BASE_URL}/v3/decks/${Input.path(deck.id, 'id')}/use-preferred`;
		const init = DecksApi.mutationInit(deck, 'POST');
		this.reader.validateInput('decksUsePreferred', { deck });

		await this.reader.empty('decksUsePreferred', path, init);
	}

	/**
	 * Reads the signed-in viewer's state for one deck
	 * (`GET /v2/decks/all/{publicId}/viewer`): whether it owns, liked, pinned and
	 * bookmarked the deck, plus the passive `tags`, `preferredPrintings` and
	 * `collection` maps the deck page reads. `publicId` is `decks[].publicId`
	 * from `decks.list()`, the same id `deckList.findById()` takes.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async viewer(publicId: string): Promise<DeckViewerType> {
		const path = Input.path(publicId, 'publicId');
		this.reader.validateInput('decksViewer', { publicId });

		return this.reader.json('decksViewer', `${API_BASE_URL}/v2/decks/all/${path}/viewer`, { method: 'GET' });
	}

	/**
	 * Sends one override toggle selected from `CARD_OVERRIDES`.
	 */
	private async applyCardOverride(
		deck: DeckReference,
		cardId: string,
		kind: CardOverrideKind,
		action: CardOverrideAction,
		body?: Record<string, unknown>,
		validation?: Record<string, unknown>
	): Promise<void> {
		const override = CARD_OVERRIDES[kind];
		const operation = override[action];
		this.requireSession(operation.method);
		const path = DecksApi.cardUrl(deck, cardId, override.suffix, override.version);
		const init = DecksApi.mutationInit(deck, operation.http, body);
		this.reader.validateInput(operation.contract, { cardId, deck, ...validation });

		await this.reader.empty(operation.contract, path, init);
	}

	/**
	 * The four personal search endpoints only differ in their path, so they
	 * share the pagination handling here.
	 */
	private librarySearchUrl(kind: LibrarySearchKind, options: LibrarySearchOptions): string {
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);

		return Query.withParameters(`${API_BASE_URL}${LIBRARY_SEARCH_PATH[kind]}`, parameters);
	}

	/**
	 * The session every mutating method needs. A missing one fails here,
	 * before any request, instead of turning into an anonymous call that
	 * Moxfield answers with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`decks.${method}() needs a session`);
		}
	}
}

export default DecksApi;
