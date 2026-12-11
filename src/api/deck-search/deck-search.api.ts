import type { ResponseReader } from '../../reader/response-reader.type';
import type { DeckSearchType } from '../../schema/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';

const SORT_MAP = {
	mostLiked: { sortDirection: 'descending', sortType: 'likes' },
	mostViewed: { sortDirection: 'descending', sortType: 'views' },
	recent: { sortDirection: 'descending', sortType: 'updated' },
} as const;

type DeckSearchSort = keyof typeof SORT_MAP;
type DeckSearchSortType = 'colors' | 'comments' | 'created' | 'deckBracket' | 'format' | 'likes' | 'updated' | 'views';
type DeckSearchSortDirection = 'ascending' | 'descending';

interface DeckSearchOptions {
	authorUserNames?: string[] | undefined;
	/**
	 * Restrict results to decks containing the card in the given board
	 * (for example `mainboard` or `commanders`).
	 */
	board?: string | undefined;
	cardId?: string | undefined;
	commanderCardId?: string | undefined;
	/**
	 * Filter by the commander's signature spell card ID.
	 */
	commanderSignatureSpellCardId?: string | undefined;
	companionCardId?: string | undefined;
	deckName?: string | undefined;
	/**
	 * Free-text filter forwarded to Moxfield; its exact syntax is undocumented.
	 */
	filter?: string | undefined;
	fmt?: string | undefined;
	hubName?: string | undefined;
	/**
	 * Whether to include pinned decks in the results. Defaults to the API's behavior.
	 */
	includePinned?: boolean | undefined;
	maxBracket?: number | undefined;
	minBracket?: number | undefined;
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
	partnerCardId?: string | undefined;
	/**
	 * Filter by the partner's signature spell card ID.
	 */
	partnerSignatureSpellCardId?: string | undefined;
	/**
	 * Alias for `deckName`: the API has no free-text `q` parameter, so `q` is sent
	 * as `deckName` and therefore filters by deck name. Ignored when `deckName` is set.
	 */
	q?: string | undefined;
	/**
	 * Whether to use the SFW (safe-for-work) search endpoint (`/v2/decks/search-sfw`)
	 * instead of the unfiltered one (`/v2/decks/search`). Defaults to `true`.
	 */
	sfw?: boolean | undefined;
	/**
	 * Whether to include decks that are not legal in their format. Defaults to the API's behavior.
	 */
	showIllegal?: boolean | undefined;
	/**
	 * Convenience shorthand for common sort orders. Takes precedence over sortType/sortDirection.
	 */
	sort?: DeckSearchSort | undefined;
	sortDirection?: DeckSearchSortDirection | undefined;
	sortType?: DeckSearchSortType | undefined;
}

interface DeckSearchTopOptions extends Omit<DeckSearchOptions, 'pageNumber' | 'pageSize'> {
	/**
	 * Total number of results to return, auto-paginating across multiple pages as needed.
	 */
	limit: number;
	pageSize?: number | undefined;
}

class DeckSearchApi {
	constructor(private readonly reader: ResponseReader) {}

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

		return this.reader.json('deckSearchSearch', buildSearchUrl(resolved, sfw), { method: 'GET' });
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

		const perPage = pageSize ?? Math.min(limit, 100);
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

// eslint-disable-next-line unicorn/consistent-boolean-name
function buildSearchUrl(parameters_: Record<string, unknown>, sfw: boolean): string {
	const parameters = new URLSearchParams();
	for (const [key, value] of Object.entries(parameters_)) {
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

	return `${API_BASE_URL}${path}?${parameters}`;
}

export type { DeckSearchOptions, DeckSearchTopOptions };
export default DeckSearchApi;
