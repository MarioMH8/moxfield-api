import type { AccountSession } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	CollectionSearchOptions,
	TradeBinderCreateOptions,
	TradeBinderDeleteOptions,
	TradeBinderSearchType,
	TradeBinderType,
	TradeBinderUpdateOptions,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

const TRADE_BINDERS_URL = `${API_BASE_URL}/v1/trade-binders`;

class TradeBindersApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: AccountSession
	) {}

	private static options(options: CollectionSearchOptions): CollectionSearchOptions {
		const raw: unknown = options;
		if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
			throw new TypeError('options must be an object');
		}

		return options;
	}

	/**
	 * Creates a trade binder in the signed-in account
	 * (`POST /v1/trade-binders`). `name` and `visibility` are required; the
	 * optional `description` is sent only when set. The answer is the new
	 * binder with its internal `id` and public `publicId`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async create(options: TradeBinderCreateOptions): Promise<TradeBinderType> {
		this.requireSession('create');
		const payload: Record<string, unknown> = {
			name: Input.required(options.name, 'name'),
			visibility: options.visibility,
		};
		if (options.description !== undefined) {
			payload['description'] = options.description;
		}
		this.reader.validateInput('tradeBindersCreate', { options });

		return this.reader.json('tradeBindersCreate', TRADE_BINDERS_URL, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Deletes one trade binder (`DELETE /v1/trade-binders/{id}`). `id` is the
	 * internal binder id from `tradeBinders.list()`, not its `publicId`. When
	 * `options.deleteCards` is true the cards stored in the binder are deleted
	 * too; otherwise they stay in the collection. Moxfield answers without a
	 * body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async delete(id: string, options: TradeBinderDeleteOptions = {}): Promise<void> {
		this.requireSession('delete');
		const path = Input.path(id, 'id');
		const parameters = new URLSearchParams();
		if (options.deleteCards !== undefined) {
			parameters.set('deleteCards', String(options.deleteCards));
		}
		this.reader.validateInput('tradeBindersDelete', { id, options });

		await this.reader.empty(
			'tradeBindersDelete',
			Query.withParameters(`${TRADE_BINDERS_URL}/${path}`, parameters),
			{ method: 'DELETE' }
		);
	}

	/**
	 * Searches one trade binder
	 * (`GET /v1/trade-binders/{publicId}/search`), one page at a time, with the
	 * filters of the binder page. `publicId` is the binder's public id, not its
	 * internal one; the answer carries the binder itself plus its cards as
	 * collection items.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async get(publicId: string, options: CollectionSearchOptions = {}): Promise<TradeBinderSearchType> {
		this.requireSession('get');
		const path = Input.path(publicId, 'publicId');
		const parsedOptions = TradeBindersApi.options(options);
		this.reader.validateInput('tradeBindersGet', { options, publicId });

		return this.reader.json(
			'tradeBindersGet',
			Query.withParameters(`${TRADE_BINDERS_URL}/${path}/search`, this.parameters(parsedOptions)),
			{ method: 'GET' }
		);
	}

	/**
	 * Lists the trade binders of the signed-in account
	 * (`GET /v1/trade-binders`). The answer is the whole list, not a page: each
	 * binder carries its `publicId` (the one the binder page and `get()` take)
	 * and its `id` (the one the write methods take).
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async list(): Promise<TradeBinderType[]> {
		this.requireSession('list');

		return this.reader.json('tradeBindersList', TRADE_BINDERS_URL, { method: 'GET' });
	}

	/**
	 * Edits one trade binder (`PUT /v1/trade-binders/{id}`). At least one of
	 * `name`, `description` or `visibility` is required; `null` clears the
	 * description. The answer is the updated binder.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async update(id: string, options: TradeBinderUpdateOptions): Promise<TradeBinderType> {
		this.requireSession('update');
		const path = Input.path(id, 'id');
		const payload: Record<string, unknown> = {};
		if (options.description !== undefined) {
			payload['description'] = options.description;
		}
		if (options.name !== undefined) {
			payload['name'] = Input.required(options.name, 'name');
		}
		if (options.visibility !== undefined) {
			payload['visibility'] = options.visibility;
		}
		if (Object.keys(payload).length === 0) {
			throw new TypeError('options must contain at least one trade binder field');
		}
		this.reader.validateInput('tradeBindersUpdate', { id, options });

		return this.reader.json('tradeBindersUpdate', `${TRADE_BINDERS_URL}/${path}`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Builds the query string of a binder search. It takes the same filters as
	 * the collection search, so a blank text value is left out and a boolean is
	 * only sent when the caller set it.
	 */
	private parameters(options: CollectionSearchOptions): URLSearchParams {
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

		return parameters;
	}

	/**
	 * The session every trade binder read needs. A missing one fails here,
	 * before any request, instead of turning into an anonymous call that
	 * Moxfield answers with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`tradeBinders.${method}() needs a session`);
		}
	}
}

export default TradeBindersApi;
