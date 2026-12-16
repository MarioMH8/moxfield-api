import { z } from 'zod';

import { collectorNumber, nonEmptyString } from '../internal';

const CardLookupOptionsSchema = z.strictObject({
	collectorNumber: collectorNumber.optional().describe('Collector number inside the set.'),
	name: nonEmptyString.describe('Exact card name.'),
	set: z.string().optional().describe('Optional set code.'),
});

export default CardLookupOptionsSchema;
