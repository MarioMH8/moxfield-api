import { z } from 'zod';

import { DeckSearchItemSchema } from '../deck-search-item';
import { FolderSchema } from '../folder';

/**
 * One deck in the signed-in user's library. It is the same summary the deck
 * search returns, plus the folder it lives in and whether the user pinned it.
 *
 * `folder` is absent for a deck that sits at the root of the library.
 */
const DeckSummarySchema = z.strictObject({
	...DeckSearchItemSchema.shape,
	folder: FolderSchema.nullish(),
	isPinned: z.boolean(),
});

export default DeckSummarySchema;
