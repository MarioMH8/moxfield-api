import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const LibrarySearchOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
});

export default LibrarySearchOptionsSchema;
