import { z } from 'zod';

import { nonEmptyString } from '../internal';

const CuratedDeckAddDeckOptionsSchema = z.strictObject({
	deckId: nonEmptyString.describe('Internal deck id (`decks[].id`) to add to the list.'),
	folder: z.string().optional().describe('Optional folder label inside the list.'),
});

export default CuratedDeckAddDeckOptionsSchema;
