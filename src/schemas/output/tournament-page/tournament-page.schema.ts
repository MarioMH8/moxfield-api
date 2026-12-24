import { z } from 'zod';

import { TournamentSchema } from '../tournament';

const TournamentPageSchema = z.strictObject({
	data: z.array(TournamentSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default TournamentPageSchema;
