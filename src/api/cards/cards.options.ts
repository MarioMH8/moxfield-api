/**
 * `lookup()` resolves one exact printing: the name is required, and the set and
 * collector number narrow it down, so `name=Sol Ring` alone answers a printing
 * while `set=ecc&cn=57` answers that one.
 */
interface CardLookupOptions {
	collectorNumber?: number | string | undefined;
	name: string;
	set?: string | undefined;
}

/**
 * `named()` is the fuzzy name match behind the deck editor's card box: `fuzzy`
 * is matched against the card name and `set` restricts the answer to one set.
 */
interface CardNamedOptions {
	set?: string | undefined;
}

/**
 * The card search pages with `page`, not `pageNumber`, and answers a fixed page
 * of cards, so there is no page size to configure.
 */
interface CardSearchOptions {
	pageNumber?: number | undefined;
}

export type { CardLookupOptions, CardNamedOptions, CardSearchOptions };
