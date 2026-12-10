import type z from 'zod';

import type DeckPrimerSchema from './deck-primer.schema';

export type DeckPrimerType = z.infer<typeof DeckPrimerSchema>;
