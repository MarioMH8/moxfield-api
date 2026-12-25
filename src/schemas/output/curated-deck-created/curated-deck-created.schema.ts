import { z } from 'zod';

const CuratedDeckCreatedSchema = z.strictObject({
	id: z.string(),
});

export default CuratedDeckCreatedSchema;
