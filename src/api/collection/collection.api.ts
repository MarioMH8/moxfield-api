import type { AccountSession } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { CollectionSearchOptions, CollectionSearchType, PublicCollectionSearchType } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

const COLLECTION_SEARCH_URL = `${API_BASE_URL}/v1/collections/search`;

class CollectionApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: AccountSession
	) {}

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
	 * The session every authenticated collection read needs. A missing one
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
