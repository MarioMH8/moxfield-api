import type { PaginationOptions } from '../pagination.options';

type DeckSearchSort = 'mostLiked' | 'mostViewed' | 'recent';

type DeckSearchSortDirection = 'ascending' | 'descending';

type DeckSearchSortType = 'colors' | 'comments' | 'created' | 'deckBracket' | 'format' | 'likes' | 'updated' | 'views';

interface DeckSearchOptions extends PaginationOptions {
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

export type { DeckSearchOptions, DeckSearchSort, DeckSearchSortDirection, DeckSearchSortType, DeckSearchTopOptions };
