import { z } from 'zod';

import { DeckSearchItemSchema } from '../deck-search-item';

const CuratedDeckEntrySchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	deck: DeckSearchItemSchema,
	folder: z.string().nullish(),
});

export default CuratedDeckEntrySchema;
