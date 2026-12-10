import type z from 'zod';

import type HubSearchSchema from './hub-search.schema';

export type HubSearchType = z.infer<typeof HubSearchSchema>;
