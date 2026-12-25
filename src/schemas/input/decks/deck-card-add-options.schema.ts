import { z } from 'zod';

import FinishSchema from '../../output/finish/finish.schema';
import { nonEmptyString, quantity } from '../internal';

const DeckCardAddOptionsSchema = z.strictObject({
	cardId: nonEmptyString.describe('Printing id of the card, not its uniqueCardId.'),
	finish: FinishSchema.optional().describe('Finish of the copies; Moxfield keeps the default when omitted.'),
	quantity: quantity.describe('Copies to add, 1-99.'),
	usePrefPrinting: z.boolean().optional().describe('Resolve the card with the preferred printing (default true).'),
});

export default DeckCardAddOptionsSchema;
