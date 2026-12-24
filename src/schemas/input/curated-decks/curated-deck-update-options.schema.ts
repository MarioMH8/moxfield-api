import { z } from 'zod';

import VisibilitySchema from '../../output/visibility/visibility.schema';
import { nonEmptyString } from '../internal';

const CuratedDeckUpdateOptionsSchema = z.strictObject({
	description: z.string().optional().describe('List description.'),
	name: nonEmptyString.optional().describe('List name; trimmed when provided.'),
	notes: z.string().optional().describe('Private notes for the list.'),
	visibility: VisibilitySchema.optional().describe('List visibility.'),
});

export default CuratedDeckUpdateOptionsSchema;
