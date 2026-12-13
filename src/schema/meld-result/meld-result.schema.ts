import { z } from 'zod';

const MeldResultSchema = z.strictObject({
	id: z.string(),
	imageCardId: z.string(),
	imageCardIdIsCardFace: z.boolean(),
	name: z.string(),
	uniqueCardId: z.string(),
});

export default MeldResultSchema;
