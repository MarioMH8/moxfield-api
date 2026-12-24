import { z } from 'zod';

import { AuthorSchema } from '../author';
import { VisibilitySchema } from '../visibility';

const CuratedDeckSummarySchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	createdByUser: AuthorSchema,
	deckCount: z.number(),
	description: z.string().nullish(),
	id: z.string(),
	lastUpdatedAtUtc: z.coerce.date(),
	likeCount: z.number(),
	name: z.string(),
	visibility: VisibilitySchema,
});

export default CuratedDeckSummarySchema;
