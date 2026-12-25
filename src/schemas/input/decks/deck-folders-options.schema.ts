import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const DeckFoldersOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	filter: z.string().optional().describe('Case-insensitive substring match on the folder name.'),
});

export default DeckFoldersOptionsSchema;
