import { z } from 'zod';

import { CardSchema } from '../card';

const CardSearchSchema = z.strictObject({
	data: z.array(CardSchema),
	hasMore: z.boolean(),
	totalCards: z.number(),
});

export default CardSearchSchema;
