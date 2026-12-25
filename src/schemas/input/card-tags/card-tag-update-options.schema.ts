import { z } from 'zod';

import { nonEmptyString } from '../internal';

const CardTagUpdateOptionsSchema = z.strictObject({
	deckId: z.string().optional().describe('Internal id of the deck that owns the tag; omitted for a global tag.'),
	name: nonEmptyString.describe('New name of the tag; trimmed and required.'),
});

export default CardTagUpdateOptionsSchema;
