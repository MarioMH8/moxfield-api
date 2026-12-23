import { z } from 'zod';

import VisibilitySchema from '../../output/visibility/visibility.schema';
import { nonEmptyString } from '../internal';

/**
 * Body of `POST /v1/trade-binders`: the name, optional description and
 * visibility of the new binder.
 */
const TradeBinderCreateOptionsSchema = z.strictObject({
	description: z.string().nullable().optional().describe('Description of the binder; null keeps it empty.'),
	name: nonEmptyString.describe('Name of the trade binder.'),
	visibility: VisibilitySchema.describe('Who can see the binder.'),
});

export default TradeBinderCreateOptionsSchema;
