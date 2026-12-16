import { z } from 'zod';

import { PersonalDeckSchema } from '../personal-deck';

/**
 * One page of the signed-in account's personal deck search.
 */
const PersonalDeckSearchSchema = z.strictObject({
	data: z.array(PersonalDeckSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default PersonalDeckSearchSchema;
