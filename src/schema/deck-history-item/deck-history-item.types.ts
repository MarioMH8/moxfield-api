import type z from 'zod';

import type DeckHistoryItemSchema from './deck-history-item.schema';

export type DeckHistoryItemType = z.infer<typeof DeckHistoryItemSchema>;
