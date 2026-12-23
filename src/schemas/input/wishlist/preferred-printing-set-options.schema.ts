import { z } from 'zod';

import FinishSchema from '../../output/finish/finish.schema';
import { nonEmptyString } from '../internal';

/**
 * Body of `PUT /preferred-printings/{uniqueCardId}`: the printing and finish
 * the account prefers for that card.
 */
const PreferredPrintingSetOptionsSchema = z.strictObject({
	cardId: nonEmptyString.describe('Printing id of the preferred printing, not its uniqueCardId.'),
	finish: FinishSchema.describe('Finish the account prefers for the card.'),
});

export default PreferredPrintingSetOptionsSchema;
