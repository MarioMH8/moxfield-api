import type z from 'zod';

import type CommanderCardsSchema from './commander-cards.schema';

export type CommanderCardsType = z.infer<typeof CommanderCardsSchema>;
