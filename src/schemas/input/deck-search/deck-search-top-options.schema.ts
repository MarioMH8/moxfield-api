import { pageSize, positiveInteger } from '../internal';
import DeckSearchOptionsSchema from './deck-search-options.schema';

const DeckSearchTopOptionsSchema = DeckSearchOptionsSchema.omit({ pageNumber: true, pageSize: true }).extend({
	limit: positiveInteger.describe('Total number of results to return, auto-paginating across pages.'),
	pageSize: pageSize.optional().describe('Page size used while paginating, between 1 and 100.'),
});

export default DeckSearchTopOptionsSchema;
