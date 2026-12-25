import { z } from 'zod';

const CuratedDeckViewerSchema = z.strictObject({
	isLiked: z.boolean(),
	isPinned: z.boolean(),
	notes: z.string().nullish(),
});

export default CuratedDeckViewerSchema;
