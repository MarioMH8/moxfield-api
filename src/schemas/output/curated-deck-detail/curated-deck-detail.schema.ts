import { z } from 'zod';

import { AuthorSchema } from '../author';
import { CuratedDeckDecksPageSchema } from '../curated-deck-decks-page';
import { VisibilitySchema } from '../visibility';

const CuratedDeckDetailSchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	createdByUser: AuthorSchema,
	decks: CuratedDeckDecksPageSchema,
	deckCount: z.number(),
	description: z.string().nullish(),
	hashtags: z.array(z.string()),
	id: z.string(),
	likeCount: z.number(),
	name: z.string(),
	visibility: VisibilitySchema,
});

export default CuratedDeckDetailSchema;
