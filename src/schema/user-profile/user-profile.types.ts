import type z from 'zod';

import type UserProfileSchema from './user-profile.schema';

export type UserProfileType = z.infer<typeof UserProfileSchema>;
