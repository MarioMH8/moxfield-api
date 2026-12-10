import type z from 'zod';

import type BadgeSchema from './badge.schema';

export type BadgeType = z.infer<typeof BadgeSchema>;
