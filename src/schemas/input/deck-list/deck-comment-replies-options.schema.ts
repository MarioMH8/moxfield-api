import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const DeckCommentRepliesOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
});

export default DeckCommentRepliesOptionsSchema;
