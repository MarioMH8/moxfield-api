import { z } from 'zod';

/**
 * Shared pure input validators. They only check values: no trimming, coercion
 * or defaults, so a validated value is the value the API receives.
 */
const nonEmptyString = z.string().min(1).regex(/\S/, { message: 'must not be blank' });

const collectorNumber = z.union([z.string(), z.number()]);
const positiveInteger = z.number().int().min(1);
const pageSize = z.number().int().min(1).max(100);
const quantity = z.number().int().min(1).max(99);
const bracket = z.number().int().min(1).max(5);
const nonNegativeInteger = z.number().int().min(0);

export { bracket, collectorNumber, nonEmptyString, nonNegativeInteger, pageSize, positiveInteger, quantity };
