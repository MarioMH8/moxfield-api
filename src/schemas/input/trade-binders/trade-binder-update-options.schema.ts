import { z } from 'zod';

import VisibilitySchema from '../../output/visibility/visibility.schema';
import { nonEmptyString } from '../internal';

/**
 * Fields that can change on one trade binder (`PUT /v1/trade-binders/{id}`).
 * Omitting a field keeps its current value; `null` clears the description.
 */
const TradeBinderUpdateOptionsSchema = z.strictObject({
	description: z.string().nullable().optional().describe('New description; null clears it.'),
	name: nonEmptyString.optional().describe('New name of the binder.'),
	visibility: VisibilitySchema.optional().describe('New visibility of the binder.'),
});

export default TradeBinderUpdateOptionsSchema;
