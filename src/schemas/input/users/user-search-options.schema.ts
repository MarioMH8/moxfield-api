import { z } from 'zod';

import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const UserSearchOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
});

export default UserSearchOptionsSchema;
