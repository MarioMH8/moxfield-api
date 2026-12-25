import { z } from 'zod';

import DeckSearchSortSchema from '../deck-search/deck-search-sort.schema';
import DeckSearchSortDirectionSchema from '../deck-search/deck-search-sort-direction.schema';
import DeckSearchSortTypeSchema from '../deck-search/deck-search-sort-type.schema';
import { pageSize, positiveInteger } from '../internal';

const PackageSearchOptionsSchema = z.strictObject({
	deckName: z.string().optional().describe('Package name filter.'),
	filter: z.string().optional().describe('Free-text filter forwarded to Moxfield.'),
	pageNumber: positiveInteger.optional().describe('1-based page number.'),
	pageSize: pageSize.optional().describe('Page size, between 1 and 100.'),
	q: z.string().optional().describe('Alias for deckName: searches by package name.'),
	sort: DeckSearchSortSchema.optional().describe('Convenience sort shorthand.'),
	sortDirection: DeckSearchSortDirectionSchema.optional().describe('Sort direction.'),
	sortType: DeckSearchSortTypeSchema.optional().describe('Sort field.'),
});

export default PackageSearchOptionsSchema;
