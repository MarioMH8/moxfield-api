import type { ResponseReader } from '../../reader/response-reader.type';
import type { DeckSearchOptions, DeckSearchSort, DeckSearchTopOptions, DeckSearchType } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';

const SORT_MAP: Record<DeckSearchSort, { sortDirection: 'descending'; sortType: string }> = {
	mostLiked: { sortDirection: 'descending', sortType: 'likes' },
	mostViewed: { sortDirection: 'descending', sortType: 'views' },
	recent: { sortDirection: 'descending', sortType: 'updated' },
};

class DeckSearchApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Builds a deck search URL from the resolved parameters, skipping undefined
	 * values and serializing arrays as Moxfield's comma-separated lists.
	 */
	// eslint-disable-next-line unicorn/consistent-boolean-name
	private static buildSearchUrl(values: Record<string, unknown>, sfw: boolean): string {
		const parameters = new URLSearchParams();
		for (const [key, value] of Object.entries(values)) {
			if (value === undefined) {
				continue;
			}
			if (Array.isArray(value)) {
				parameters.set(key, (value as (number | string)[]).join(','));
				continue;
			}
			if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
				parameters.set(key, String(value));
			}
		}

		const path = sfw ? '/v2/decks/search-sfw' : '/v2/decks/search';

		return `${API_BASE_URL}${path}?${parameters.toString()}`;
	}

	/**
	 * Single-page wrapper around the Moxfield decks search endpoint.
	 * Returns the API response as-is, including its pagination metadata.
	 *
	 * `q` is an alias for `deckName` (the API does not support free-text `q`),
	 * and `deckName` wins when both are given.
	 *
	 * Note: Moxfield caps `totalResults` at 10000 for every search.
	 */
	async search(options: DeckSearchOptions = {}): Promise<DeckSearchType> {
		const { pageNumber, pageSize, q, sfw = true, sort, ...rest } = options;
		const resolved = {
			...rest,
			...(pageNumber !== undefined && { pageNumber: Pagination.pageNumber(pageNumber) }),
			...(pageSize !== undefined && { pageSize: Pagination.pageSize(pageSize) }),
			...(q !== undefined && rest.deckName === undefined && { deckName: q }),
			...(sort !== undefined && SORT_MAP[sort]),
		};

		const url = DeckSearchApi.buildSearchUrl(resolved, sfw);
		this.reader.validateInput('deckSearchSearch', { options });

		return this.reader.json('deckSearchSearch', url, { method: 'GET' });
	}

	/**
	 * Aggregates up to `limit` results across multiple pages of the search endpoint.
	 * The returned pagination metadata describes the first page fetched; `data` contains
	 * the aggregated, de-duplicated, truncated result set.
	 *
	 * Note: Moxfield caps `totalResults` at 10000, so pagination cannot go beyond it.
	 */
	async searchTop(options: DeckSearchTopOptions): Promise<DeckSearchType> {
		const { limit, pageSize, sfw, ...rest } = options;
		const perPage = pageSize === undefined ? Math.min(limit, 100) : Pagination.pageSize(pageSize);
		this.reader.validateInput('deckSearchSearchTop', { options });
		const firstResponse = await this.search({ ...rest, pageNumber: 1, pageSize: perPage, sfw });

		const allData: DeckSearchType['data'] = [...firstResponse.data];

		if (allData.length < limit && firstResponse.totalPages > 1) {
			const pagesNeeded = Math.ceil((limit - allData.length) / perPage);
			const lastPage = Math.min(firstResponse.totalPages, 1 + pagesNeeded);
			const pageNumbers = Array.from({ length: lastPage - 1 }, (_, index) => 2 + index);

			const responses = await Promise.all(
				pageNumbers.map(page => this.search({ ...rest, pageNumber: page, pageSize: perPage, sfw }))
			);

			for (const response of responses) {
				allData.push(...response.data);
			}
		}

		return { ...firstResponse, data: allData.slice(0, limit) };
	}
}

export default DeckSearchApi;
