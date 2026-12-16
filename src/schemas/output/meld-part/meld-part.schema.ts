import { z } from 'zod';

const MeldPartSchema = z.strictObject({
	id: z.string(),
	imageCardId: z.string(),
	imageCardIdIsCardFace: z.boolean(),
	name: z.string(),
	uniqueCardId: z.string(),
});

export default MeldPartSchema;
