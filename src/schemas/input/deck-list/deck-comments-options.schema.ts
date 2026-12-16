import { z } from 'zod';

import { nonNegativeInteger } from '../internal';
import PaginationOptionsSchema from '../pagination/pagination-options.schema';
import DeckCommentsSortDirectionSchema from './deck-comments-sort-direction.schema';

const DeckCommentsOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	replyCount: nonNegativeInteger.optional().describe('How many replies each comment carries inline.'),
	sortDirection: DeckCommentsSortDirectionSchema.optional().describe('Comment sort direction.'),
});

export default DeckCommentsOptionsSchema;
