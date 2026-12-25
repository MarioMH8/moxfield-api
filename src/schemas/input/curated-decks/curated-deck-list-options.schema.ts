import { z } from 'zod';

import DeckSearchSortDirectionSchema from '../deck-search/deck-search-sort-direction.schema';
import { pageSize, positiveInteger } from '../internal';

const CuratedDeckListOptionsSchema = z.strictObject({
	pageNumber: positiveInteger.optional().describe('1-based page number.'),
	pageSize: pageSize.optional().describe('Page size, between 1 and 100.'),
	sortDirection: DeckSearchSortDirectionSchema.optional().describe('Sort direction for by-user lists.'),
	sortType: z.string().optional().describe('Sort field for by-user lists, for example name.'),
});

export default CuratedDeckListOptionsSchema;
