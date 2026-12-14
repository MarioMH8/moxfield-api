import { z } from 'zod';

import { BoardsSchema } from '../boards';

/**
 * The editable boards of a deck in the bulk edit view. `boards` has the same
 * shape `deckList.findById()` exposes: one entry per board, keyed by board type,
 * with the cards keyed by name.
 */
const DeckBulkEditSchema = z.strictObject({
	boards: BoardsSchema,
});

export default DeckBulkEditSchema;
