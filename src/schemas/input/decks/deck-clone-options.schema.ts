import { z } from 'zod';

import { nonEmptyString } from '../internal';

const DeckCloneOptionsSchema = z.strictObject({
	includePrimer: z.boolean().optional().describe('Copy the primer into the clone.'),
	includeTags: z.boolean().optional().describe('Copy the author tags into the clone.'),
	name: nonEmptyString.describe('Name of the clone; trimmed and required.'),
});

export default DeckCloneOptionsSchema;
