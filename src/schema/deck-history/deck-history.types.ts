import type z from 'zod';

import type DeckHistorySchema from './deck-history.schema';

export type DeckHistoryType = z.infer<typeof DeckHistorySchema>;
