import { z } from 'zod';

import FinishSchema from '../../output/finish/finish.schema';
import { nonEmptyString } from '../internal';

const DeckCardEditionOptionsSchema = z.strictObject({
	finish: FinishSchema.optional().describe('Finish of the copies; omitted keeps the default.'),
	isAlter: z.boolean().optional().describe('Keep the alter flag of the printing.'),
	newEditionCardId: nonEmptyString.describe('Printing id of the new edition, not its uniqueCardId.'),
});

export default DeckCardEditionOptionsSchema;
