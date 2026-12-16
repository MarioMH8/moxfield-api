import { z } from 'zod';

import { BoardTypeSchema } from '../board-type';

/**
 * The bulk edit view of a deck: one decklist text per board (`boards`) plus the
 * flags that decide how the editor resolves printings. Moxfield omits the
 * commander and partner boards from `boards`, even when deck counters include
 * them.
 */
const DeckBulkEditSchema = z.strictObject({
	allowMultiplePrintings: z.boolean(),
	boards: z.partialRecord(BoardTypeSchema, z.string()),
	ignoreFlavorNames: z.boolean(),
	pricingProvider: z.string(),
	usePrefPrintings: z.boolean(),
});

export default DeckBulkEditSchema;
