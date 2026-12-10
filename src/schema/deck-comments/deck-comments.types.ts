import type z from 'zod';

import type DeckCommentsSchema from './deck-comments.schema';

export type DeckCommentsType = z.infer<typeof DeckCommentsSchema>;
