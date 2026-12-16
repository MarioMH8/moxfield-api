/**
 * The card search pages with `page`, not `pageNumber`, and answers a fixed page
 * of cards, so there is no page size to configure.
 */
export interface CardSearchOptions {
	pageNumber?: number | undefined;
}
