import { z } from 'zod';

import { UserSummarySchema } from '../user-summary';
import type { DeckCommentType } from './deck-comment.types';

const DeckCommentSchema: z.ZodType<DeckCommentType> = z.strictObject({
	createdAtUtc: z.coerce.date(),
	createdByUser: UserSummarySchema,
	id: z.string(),
	isDeleted: z.boolean(),
	isEdited: z.boolean(),
	isLiked: z.boolean(),
	isModerated: z.boolean(),
	lastUpdatedAtUtc: z.coerce.date(),
	likeCount: z.number(),

	replies: z.array(z.lazy(() => DeckCommentSchema)).optional(),
	replyCount: z.number(),
	text: z.string(),
});

export default DeckCommentSchema;
