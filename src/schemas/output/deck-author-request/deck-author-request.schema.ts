import { z } from 'zod';

import { AuthorSchema } from '../author';
import { DeckListSchema } from '../deck-list';

/**
 * One pending co-author request: the deck that received it and the user who
 * asked to become an author.
 */
const DeckAuthorRequestSchema = z.strictObject({
	deck: DeckListSchema,
	user: AuthorSchema,
});

export default DeckAuthorRequestSchema;
