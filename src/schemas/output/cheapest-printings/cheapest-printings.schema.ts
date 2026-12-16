import { z } from 'zod';

import { FinishSchema } from '../finish';

const CheapestPrintingSchema = z.object({
	cardId: z.string(),
	finish: FinishSchema,
	price: z.number().nullish(),
});

const CheapestPrintingsSchema = z.record(z.string(), z.record(z.string(), CheapestPrintingSchema));

export default CheapestPrintingsSchema;
