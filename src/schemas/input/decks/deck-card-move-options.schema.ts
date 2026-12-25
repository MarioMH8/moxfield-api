import { z } from 'zod';

import PrintCardSchema from '../../output/print-card/print-card.schema';
import { quantity } from '../internal';

const DeckCardMoveOptionsSchema = z.strictObject({
	quantity: quantity.describe('Copies to move; the rest stay on the source board.'),
	sourcePrintingData: z
		.array(PrintCardSchema)
		.optional()
		.describe('Printing data the source board keeps; omitted, Moxfield derives it.'),
	targetPrintingData: z
		.array(PrintCardSchema)
		.optional()
		.describe('Printing data the target board receives; omitted, Moxfield derives it.'),
});

export default DeckCardMoveOptionsSchema;
