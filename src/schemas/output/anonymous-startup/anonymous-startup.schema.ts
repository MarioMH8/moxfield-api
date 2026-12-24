import { z } from 'zod';

import { AccountListsSchema } from '../account-lists';
import { CommanderBracketsSchema } from '../commander-brackets';

/**
 * Public bootstrap payload from `GET /v1/startup/anonymous`: Commander card
 * lists keyed by `uniqueCardId` and the bracket rules metadata.
 */
const AnonymousStartupSchema = z.strictObject({
	allLists: AccountListsSchema,
	commanderBrackets: CommanderBracketsSchema,
});

export default AnonymousStartupSchema;
