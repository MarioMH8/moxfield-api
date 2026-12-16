import { z } from 'zod';

import FinishSchema from '../../output/finish/finish.schema';
import { quantity } from '../internal';
import DeckCardPrintingDataSchema from './deck-card-printing-data.schema';

const DeckCardUpdateOptionsSchema = z.strictObject({
	finish: FinishSchema.optional().describe('Finish of the copies; omitted keeps the current one.'),
	printingData: z
		.array(DeckCardPrintingDataSchema)
		.optional()
		.describe('Per-printing breakdown when the deck allows multiple printings of a card.'),
	quantity: quantity.describe('Copies left on the board, 1-99.'),
});

export default DeckCardUpdateOptionsSchema;
