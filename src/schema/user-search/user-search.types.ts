import type z from 'zod';

import type UserSearchSchema from './user-search.schema';

export type UserSearchType = z.infer<typeof UserSearchSchema>;
