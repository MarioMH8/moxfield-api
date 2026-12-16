import { z } from 'zod';

import { bracket } from '../internal';

const DeckBracketOptionsSchema = z.strictObject({
	ignoreBrackets: z
		.boolean()
		.optional()
		.describe('Keep Moxfield from using brackets when it computes the deck bracket.'),
	userBracket: bracket.optional().describe('Bracket the deck declares, 1-5; omitted keeps the calculated one.'),
});

export default DeckBracketOptionsSchema;
