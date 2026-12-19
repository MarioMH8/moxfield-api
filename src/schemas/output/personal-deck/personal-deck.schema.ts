import { z } from 'zod';

import { DeckSearchItemSchema } from '../deck-search-item';
import { FolderSchema } from '../folder';

/**
 * One deck of the signed-in account's personal search. It is the deck search
 * item plus the folder the deck lives in; `folder` is absent for a deck at the
 * root of the library.
 */
const PersonalDeckSchema = z.strictObject({
	...DeckSearchItemSchema.shape,
	folder: FolderSchema.nullish(),
});

export default PersonalDeckSchema;
