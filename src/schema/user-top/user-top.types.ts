import type z from 'zod';

import type UserTopSchema from './user-top.schema';

export type UserTopType = z.infer<typeof UserTopSchema>;
