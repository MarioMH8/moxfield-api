import { z } from 'zod';

import FinishSchema from '../../output/finish/finish.schema';
import { nonEmptyString, quantity } from '../internal';

const DeckCardPrintingDataSchema = z.strictObject({
	finish: FinishSchema.describe('Finish of this printing.'),
	id: nonEmptyString.describe('Printing id of this entry.'),
	isAlter: z.boolean().describe('Whether the printing is an alter.'),
	isProxy: z.boolean().describe('Whether the printing is a proxy.'),
	lang: nonEmptyString.describe('Language code.'),
	quantity: quantity.describe('Copies of this printing, 1-99.'),
});

export default DeckCardPrintingDataSchema;
