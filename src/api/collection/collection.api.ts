import type { AccountSession } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	CollectionAddOptions,
	CollectionBulkMoveOptions,
	CollectionBulkOptions,
	CollectionImportOptions,
	CollectionImportType,
	CollectionItemType,
	CollectionSearchOptions,
	CollectionSearchType,
	CollectionUpdateOptions,
	PublicCollectionSearchType,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

const COLLECTION_URL = `${API_BASE_URL}/v1/collections`;
const COLLECTION_SEARCH_URL = `${COLLECTION_URL}/search`;
const COLLECTION_DOWNLOAD_URL = 'https://api.moxfield.com/v1/collections/download';
const COLLECTION_DOWNLOAD_TOKEN_URL = `${API_BASE_URL}/v1/account/token/download`;
const COLLECTION_DOWNLOAD_TYPES = ['text/plain', 'text/csv', 'application/octet-stream'] as const;

class CollectionApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: AccountSession
	) {}

	private static appendImportQuery(
		parameters: URLSearchParams,
		options: CollectionImportOptions,
		mapping: {
			hasFormat: boolean;
			hasQuantity: boolean;
			languageKey: 'defaultCardLanguageId' | 'defaultLanguageId';
		}
	): void {
		const values = this.importValues(options, mapping);
		for (const [key, value] of Object.entries(values)) {
			parameters.set(key, String(value));
		}
	}

	/**
	 * Copies the optional collection fields the caller set into the request
	 * body, keeping explicit `null` values so Moxfield clears those fields.
	 */
	private static assignOptional(
		payload: Record<string, unknown>,
		options: CollectionAddOptions | CollectionUpdateOptions
	): void {
		const fields = [
			'condition',
			'deckId',
			'finish',
			'game',
			'isAlter',
			'isProxy',
			'notes',
			'purchasePrice',
			'tradeBinderId',
		] as const;
		for (const field of fields) {
			if (options[field] !== undefined) {
				payload[field] = options[field];
			}
		}
	}

	private static cardIds(values: string[]): string[] {
		if (!Array.isArray(values) || values.length === 0) {
			throw new TypeError('collectionCardIds must contain at least one collection card id');
		}

		return values.map(id => Input.required(id, 'collectionCardIds'));
	}

	private static importProfilePayload(username: string, options: CollectionImportOptions): Record<string, unknown> {
		const values = this.importValues(options, {
			hasFormat: true,
			hasQuantity: true,
			languageKey: 'defaultCardLanguageId',
		});

		return {
			...values,
			format: Input.optional(options.format) ?? 'tappedOut',
			userName: username,
		};
	}

	private static importQuantity(value: number | undefined): number | undefined {
		return value === undefined ? undefined : this.quantity(value, 'quantity');
	}

	/**
	 * Maps the shared import options to Moxfield's `default*` names, once for
	 * both the query endpoints and the JSON-body profile import.
	 */
	private static importValues(
		options: CollectionImportOptions,
		mapping: {
			hasFormat: boolean;
			hasQuantity: boolean;
			languageKey: 'defaultCardLanguageId' | 'defaultLanguageId';
		}
	): Record<string, number | string> {
		const values: Record<string, number | string> = {};
		const notes = Input.optional(options.notes);
		if (notes !== undefined) {
			values['notes'] = notes;
		}
		if (options.game !== undefined) {
			values['game'] = options.game;
		}
		if (options.condition !== undefined) {
			values['defaultCondition'] = options.condition;
		}
		if (options.cardLanguageId !== undefined) {
			values[mapping.languageKey] = Input.required(options.cardLanguageId, 'cardLanguageId');
		}
		if (mapping.hasQuantity) {
			const quantity = this.importQuantity(options.quantity);
			if (quantity !== undefined) {
				values['defaultQuantity'] = quantity;
			}
		}
		if (options.tradeBinderId !== undefined) {
			values['tradeBinderId'] = Input.required(options.tradeBinderId, 'tradeBinderId');
		}
		const pricingProvider = Input.optional(options.pricingProvider);
		if (pricingProvider !== undefined) {
			values['pricingProvider'] = pricingProvider;
		}
		if (mapping.hasFormat && options.format !== undefined) {
			values['format'] = options.format;
		}

		return values;
	}

	private static quantity(value: number, label: string): number {
		if (!Number.isSafeInteger(value) || value < 1 || value > 99) {
			throw new RangeError(`${label} must be an integer between 1 and 99`);
		}

		return value;
	}

	/**
	 * Adds copies of one card to the signed-in collection
	 * (`POST /v1/collections`). `cardId` is the printing id,
	 * `cardLanguageId` is the language id and `quantity` is required; the
	 * optional fields mirror the collection page's editor. `setPrefPrinting`
	 * travels in the query and also stores the printing as the account's
	 * preferred printing. The answer is the new collection item, including its
	 * `id`, which `update()` and `remove()` take.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async add(options: CollectionAddOptions): Promise<CollectionItemType> {
		this.requireSession('add');
		const payload: Record<string, unknown> = {
			cardId: Input.required(options.cardId, 'cardId'),
			cardLanguageId: Input.required(options.cardLanguageId, 'cardLanguageId'),
			quantity: CollectionApi.quantity(options.quantity, 'quantity'),
		};
		CollectionApi.assignOptional(payload, options);
		const parameters = new URLSearchParams();
		if (options.setPrefPrinting !== undefined) {
			parameters.set('setPrefPrinting', String(options.setPrefPrinting));
		}
		this.reader.validateInput('collectionAdd', { options });

		return this.reader.json('collectionAdd', Query.withParameters(COLLECTION_URL, parameters), {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Moves many collection items into one trade binder
	 * (`POST /v1/collections/bulk/move-to-trade-binder`). Every id is a
	 * collection card id from `collection.search()`, and `tradeBinderId` is the
	 * internal id from `tradeBinders.list()`, not its `publicId`. Moxfield
	 * answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async bulkMoveToTradeBinder(options: CollectionBulkMoveOptions): Promise<void> {
		this.requireSession('bulkMoveToTradeBinder');
		const collectionCardIds = CollectionApi.cardIds(options.collectionCardIds);
		const tradeBinderId = Input.required(options.tradeBinderId, 'tradeBinderId');
		this.reader.validateInput('collectionBulkMoveToTradeBinder', { options });

		await this.reader.empty('collectionBulkMoveToTradeBinder', `${COLLECTION_URL}/bulk/move-to-trade-binder`, {
			body: JSON.stringify({ collectionCardIds, tradeBinderId }),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Removes many collection items (`POST /v1/collections/bulk/remove`). Each
	 * id is a collection card id from `collection.search()`. Moxfield answers
	 * without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async bulkRemove(options: CollectionBulkOptions): Promise<void> {
		this.requireSession('bulkRemove');
		const collectionCardIds = CollectionApi.cardIds(options.collectionCardIds);
		this.reader.validateInput('collectionBulkRemove', { options });

		await this.reader.empty('collectionBulkRemove', `${COLLECTION_URL}/bulk/remove`, {
			body: JSON.stringify({ collectionCardIds }),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Moves many collection items out of their trade binder
	 * (`POST /v1/collections/bulk/remove-from-trade-binder`). The items stay in
	 * the collection. Moxfield answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async bulkRemoveFromTradeBinder(options: CollectionBulkOptions): Promise<void> {
		this.requireSession('bulkRemoveFromTradeBinder');
		const collectionCardIds = CollectionApi.cardIds(options.collectionCardIds);
		this.reader.validateInput('collectionBulkRemoveFromTradeBinder', { options });

		await this.reader.empty(
			'collectionBulkRemoveFromTradeBinder',
			`${COLLECTION_URL}/bulk/remove-from-trade-binder`,
			{
				body: JSON.stringify({ collectionCardIds }),
				headers: { 'Content-Type': 'application/json' },
				method: 'POST',
			}
		);
	}

	/**
	 * Clears the whole signed-in collection (`DELETE /v1/collections`). This is
	 * a destructive call with no item filter; Moxfield answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async clear(): Promise<void> {
		this.requireSession('clear');

		await this.reader.empty('collectionClear', COLLECTION_URL, { method: 'DELETE' });
	}

	/**
	 * Downloads the signed-in collection from the legacy `api.moxfield.com`
	 * host as text or binary (`GET https://api.moxfield.com/v1/collections/download`).
	 * The download endpoint takes a short-lived token from
	 * `POST /v1/account/token/download` in the `access_token` query parameter
	 * instead of accepting the session bearer directly. The body is returned
	 * verbatim; the reader rejects an HTML challenge or any other unexpected
	 * content type instead of handing it back as data.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async download(): Promise<string> {
		this.requireSession('download');
		const token = await this.reader.json('collectionDownloadToken', COLLECTION_DOWNLOAD_TOKEN_URL, {
			method: 'POST',
		});
		const parameters = new URLSearchParams();
		parameters.set('sortColumn', 'cardName');
		parameters.set('sortDirection', 'ascending');
		parameters.set('access_token', token.access_token);

		return this.reader.text(
			Query.withParameters(COLLECTION_DOWNLOAD_URL, parameters),
			{ method: 'GET' },
			{ contentTypes: COLLECTION_DOWNLOAD_TYPES, host: 'api.moxfield.com' }
		);
	}

	/**
	 * Imports one deck into the signed-in collection
	 * (`POST /v1/collections/import-deck`). `publicDeckId` is the deck
	 * `publicId` from `decks.list()`, sent as Moxfield's required
	 * `publicDeckId` query parameter. The answer reports the imported count and
	 * the lines Moxfield could not resolve.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async importDeck(publicDeckId: string, options: CollectionImportOptions = {}): Promise<CollectionImportType> {
		this.requireSession('importDeck');
		if (options.format !== undefined) {
			throw new TypeError('importDeck does not accept format');
		}
		if (options.quantity !== undefined) {
			throw new TypeError('importDeck does not accept quantity');
		}
		const parsedDeckId = Input.required(publicDeckId, 'publicDeckId');
		const parameters = new URLSearchParams();
		parameters.set('publicDeckId', parsedDeckId);
		CollectionApi.appendImportQuery(parameters, options, {
			hasFormat: false,
			hasQuantity: false,
			languageKey: 'defaultLanguageId',
		});
		this.reader.validateInput('collectionImportDeck', { options, publicDeckId });

		return this.reader.json(
			'collectionImportDeck',
			Query.withParameters(`${COLLECTION_URL}/import-deck`, parameters),
			{ method: 'POST' }
		);
	}

	/**
	 * Imports a multipart file into the signed-in collection
	 * (`POST /v1/collections/import-file`). The file is sent as the `file`
	 * form field and the shared import options travel in the query; the
	 * default filename is `collection.txt` when the blob has no name. The
	 * answer reports the imported count and the unresolved lines.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async importFile(file: Blob, options: CollectionImportOptions = {}): Promise<CollectionImportType> {
		this.requireSession('importFile');
		const form = new FormData();
		form.append('file', file, file instanceof File && file.name !== '' ? file.name : 'collection.txt');
		const parameters = new URLSearchParams();
		CollectionApi.appendImportQuery(parameters, options, {
			hasFormat: true,
			hasQuantity: true,
			languageKey: 'defaultCardLanguageId',
		});
		const url = Query.withParameters(`${COLLECTION_URL}/import-file`, parameters);
		this.reader.validateInput('collectionImportFile', { file, options });

		return this.reader.json('collectionImportFile', url, { body: form, method: 'POST' });
	}

	/**
	 * Imports a public TappedOut profile into the signed-in collection
	 * (`POST /v1/collections/import-profile`). Moxfield sends the options and
	 * `userName` in a JSON body and only supports TappedOut profiles; `format`
	 * defaults to `tappedOut`. The answer reports the imported count and the
	 * unresolved lines.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async importProfile(username: string, options: CollectionImportOptions = {}): Promise<CollectionImportType> {
		this.requireSession('importProfile');
		if (options.format !== undefined && options.format !== 'tappedOut') {
			throw new TypeError('importProfile only supports the tappedOut format');
		}
		const parsedUsername = Input.required(username, 'userName');
		this.reader.validateInput('collectionImportProfile', { options, username });

		return this.reader.json('collectionImportProfile', `${COLLECTION_URL}/import-profile`, {
			body: JSON.stringify(CollectionApi.importProfilePayload(parsedUsername, options)),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Removes one collection item (`DELETE /v1/collections/{id}`). `id` is the
	 * collection card id from `collection.search()`, not the card or printing
	 * id. Moxfield answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async remove(id: string): Promise<void> {
		this.requireSession('remove');
		const path = Input.path(id, 'id');
		this.reader.validateInput('collectionRemove', { id });

		await this.reader.empty('collectionRemove', `${COLLECTION_URL}/${path}`, { method: 'DELETE' });
	}

	/**
	 * Searches the signed-in account's collection
	 * (`GET /v1/collections/search`), one page at a time.
	 *
	 * `q` is Scryfall syntax and the rest of the options narrow the same query
	 * the collection page's filter panel builds. The answer carries the page,
	 * the per-rarity and per-provider totals and the `searchSessionId` to keep
	 * asking the same search.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async search(options: CollectionSearchOptions = {}): Promise<CollectionSearchType> {
		this.requireSession('search');
		this.reader.validateInput('collectionSearch', { options });

		return this.reader.json('collectionSearch', this.url(COLLECTION_SEARCH_URL, options), { method: 'GET' });
	}

	/**
	 * Searches a public collection (`GET /v1/collections/search/{publicId}`),
	 * one page at a time. `publicId` is the `collectionPublicId` of the account
	 * whose collection is being read, not the account's user name.
	 *
	 * The public answer carries the owner the collection page shows and the
	 * items, but not the private account's totals. It needs no session.
	 */
	async searchPublic(publicId: string, options: CollectionSearchOptions = {}): Promise<PublicCollectionSearchType> {
		const path = Input.path(publicId, 'publicId');
		this.reader.validateInput('collectionSearchPublic', { options, publicId });

		return this.reader.json('collectionSearchPublic', this.url(`${COLLECTION_SEARCH_URL}/${path}`, options), {
			method: 'GET',
		});
	}

	/**
	 * Edits one collection item (`PUT /v1/collections/{id}`). At least one
	 * mutable field is required so a call cannot send an empty edit; `null`
	 * clears the optional strengths and links (`deckId`, `tradeBinderId`,
	 * `cardLanguageId`, `notes`, `purchasePrice`) while omitting a field keeps
	 * the current value. The answer is the updated collection item.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async update(id: string, options: CollectionUpdateOptions): Promise<CollectionItemType> {
		this.requireSession('update');
		const path = Input.path(id, 'id');
		const payload: Record<string, unknown> = {
			cardId: Input.required(options.cardId, 'cardId'),
			cardLanguageId: Input.required(options.cardLanguageId, 'cardLanguageId'),
			quantity: CollectionApi.quantity(options.quantity, 'quantity'),
		};
		CollectionApi.assignOptional(payload, options);
		this.reader.validateInput('collectionUpdate', { id, options });

		return this.reader.json('collectionUpdate', `${COLLECTION_URL}/${path}`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * The session every authenticated collection method needs. A missing one
	 * fails here, before any request, instead of turning into an anonymous call
	 * that Moxfield answers with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`collection.${method}() needs a session`);
		}
	}

	/**
	 * Builds the query string both searches share. A blank text value is left
	 * out, and a boolean is only sent when the caller set it, so `false` is a
	 * filter and `undefined` is no filter.
	 */
	private url(base: string, options: CollectionSearchOptions): string {
		const parameters = new URLSearchParams();
		Query.optional(parameters, 'q', options.q);
		Query.optional(parameters, 'searchSessionId', options.searchSessionId);
		Query.optional(parameters, 'setId', options.setId);
		Query.optional(parameters, 'deckId', options.deckId);
		Query.optional(parameters, 'rarity', options.rarity);
		Query.optional(parameters, 'condition', options.condition);
		Query.optional(parameters, 'game', options.game);
		Query.optional(parameters, 'cardLanguageId', options.cardLanguageId);
		Query.optional(parameters, 'finish', options.finish);
		Query.optional(parameters, 'notes', options.notes);
		Query.optional(parameters, 'tradeBinderId', options.tradeBinderId);
		Query.optional(parameters, 'pricingProvider', options.pricingProvider);
		Query.optional(parameters, 'sortColumn', options.sortColumn);
		Query.optional(parameters, 'sortDirection', options.sortDirection);
		if (options.isAlter !== undefined) {
			parameters.set('isAlter', String(options.isAlter));
		}
		if (options.isProxy !== undefined) {
			parameters.set('isProxy', String(options.isProxy));
		}
		if (options.priceMinimum !== undefined) {
			parameters.set('priceMinimum', String(options.priceMinimum));
		}
		if (options.priceMaximum !== undefined) {
			parameters.set('priceMaximum', String(options.priceMaximum));
		}
		Pagination.append(parameters, options);

		return Query.withParameters(base, parameters);
	}
}

export default CollectionApi;
