import type z from 'zod';

import type HubItemSchema from './hub-item.schema';

export type HubItemType = z.infer<typeof HubItemSchema>;
