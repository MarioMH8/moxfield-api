import { z } from 'zod';

import VisibilitySchema from '../../output/visibility/visibility.schema';
import { nonEmptyString } from '../internal';

const PackageCreateOptionsSchema = z.strictObject({
	description: z.string().optional().describe('Package description.'),
	mainboard: z.string().optional().describe('Package mainboard decklist text.'),
	name: nonEmptyString.describe('Name of the new package; trimmed and required.'),
	pricingProvider: z.string().optional().describe('Affiliate pricing provider.'),
	sideboard: z.string().optional().describe('Package sideboard decklist text.'),
	visibility: VisibilitySchema.describe('Package visibility.'),
});

export default PackageCreateOptionsSchema;
