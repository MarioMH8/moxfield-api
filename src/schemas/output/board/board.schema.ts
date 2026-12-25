import { z } from 'zod';

import { BoardCardSchema } from '../board-card';

const BoardSchema = z.strictObject({
	cards: z.record(z.string(), BoardCardSchema),
	count: z.number(),
});

export default BoardSchema;
