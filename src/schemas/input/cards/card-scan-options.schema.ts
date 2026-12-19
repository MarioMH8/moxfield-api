import { z } from 'zod';

import { collectorNumber } from '../internal';

const CardScanOptionsSchema = z.strictObject({
	collectorNumber: collectorNumber.optional().describe('Collector number printed on the card.'),
	set: z.string().optional().describe('Set code printed on the card.'),
});

export default CardScanOptionsSchema;
