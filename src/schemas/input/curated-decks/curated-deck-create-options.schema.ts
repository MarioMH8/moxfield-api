import { z } from 'zod';

import VisibilitySchema from '../../output/visibility/visibility.schema';
import { nonEmptyString } from '../internal';

const CuratedDeckCreateOptionsSchema = z.strictObject({
	deckId: z.string().optional().describe('Optional deck id to seed the list with.'),
	description: z.string().optional().describe('List description.'),
	name: nonEmptyString.describe('List name; trimmed and required.'),
	notes: z.string().optional().describe('Private notes for the list.'),
	visibility: VisibilitySchema.optional().describe('List visibility.'),
});

export default CuratedDeckCreateOptionsSchema;
