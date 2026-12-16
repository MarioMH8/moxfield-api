import { z } from 'zod';

import VisibilitySchema from '../../output/visibility/visibility.schema';
import { bracket, nonEmptyString } from '../internal';

const DeckUpdateOptionsSchema = z.strictObject({
	allowPrimerClone: z.boolean().optional().describe('Allow other users to clone the primer of the deck.'),
	areCommentsEnabled: z.boolean().optional().describe('Enable comments on the deck page.'),
	clearCommanders: z.boolean().optional().describe('Clear the commander board while updating the deck.'),
	deckFolderId: z.string().nullable().optional().describe('Internal id of the folder; null leaves it unfiled.'),
	description: z.string().describe('Description shown under the deck name; an empty string clears it.'),
	format: nonEmptyString.describe('Format of the deck, as Moxfield names it.'),
	hubs: z.array(nonEmptyString).optional().describe('Hub names the deck belongs to.'),
	ignoreBrackets: z.boolean().optional().describe('Ignore the bracket Moxfield derives from the decklist.'),
	mainCardId: z.string().nullable().optional().describe('Printing id of the deck thumbnail; null clears it.'),
	mainCardIdIsBackFace: z.boolean().optional().describe('Show the back face of the main card.'),
	name: nonEmptyString.describe('Deck name; trimmed and required.'),
	setId: z.string().nullable().optional().describe('Internal id of the set; null clears it.'),
	userBracket: bracket.nullable().optional().describe('Bracket the owner picked, 1-5; omitted uses automatic.'),
	visibility: VisibilitySchema.describe('Who can see the deck.'),
});

export default DeckUpdateOptionsSchema;
