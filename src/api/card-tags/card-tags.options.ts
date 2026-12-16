import type { PaginationOptions } from '../pagination.options';

interface CardTagDeleteOptions extends PaginationOptions {
	/**
	 * Internal id of the deck whose tag is deleted; omitted, Moxfield finds it
	 * from the tag.
	 */
	deckId?: string | undefined;
	/**
	 * Case-insensitive substring match on the tag name, to keep the page the
	 * caller was looking at.
	 */
	filter?: string | undefined;
	/**
	 * Internal id of the deck the caller was filtering the list by.
	 */
	filterDeckId?: string | undefined;
	/**
	 * Affiliate used to price the tagged cards.
	 */
	pricingProvider?: string | undefined;
}

interface CardTagsOptions extends PaginationOptions {
	/**
	 * Internal id of the deck to narrow the tags to; omitted, every tag of the
	 * account is listed.
	 */
	deckId?: string | undefined;
	/**
	 * Case-insensitive substring match on the tag name or card name.
	 */
	filter?: string | undefined;
	/**
	 * Affiliate used to price the tagged cards.
	 */
	pricingProvider?: string | undefined;
}

interface CardTagUpdateOptions {
	/**
	 * Internal id of the deck that owns the tag; omitted for a global tag.
	 */
	deckId?: string | undefined;
	/**
	 *New name of the tag; trimmed and required.
	 */
	name: string;
}

export type { CardTagDeleteOptions, CardTagsOptions, CardTagUpdateOptions };
