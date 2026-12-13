import type z from 'zod';

import type CheapestPrintingsSchema from './cheapest-printings.schema';

export type CheapestPrintingsType = z.infer<typeof CheapestPrintingsSchema>;
