import type z from 'zod';

import type DeckCardFilterSchema from './deck-card-filter.schema';

export type DeckCardFilterType = z.infer<typeof DeckCardFilterSchema>;
