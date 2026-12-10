import type z from 'zod';

import type UserSummarySchema from './user-summary.schema';

export type UserSummaryType = z.infer<typeof UserSummarySchema>;
