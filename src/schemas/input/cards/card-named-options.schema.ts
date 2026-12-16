import { z } from 'zod';

const CardNamedOptionsSchema = z.strictObject({
	set: z.string().optional().describe('Optional set code restricting the answer to one set.'),
});

export default CardNamedOptionsSchema;
