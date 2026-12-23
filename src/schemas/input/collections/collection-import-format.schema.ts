import { z } from 'zod';

/**
 * Formats the collection import accepts. `format` only steers the file parser
 * for `importFile()` and the profile source for `importProfile()`; Moxfield
 * defaults it to `moxfield` for files and only supports TappedOut profiles.
 */
const CollectionImportFormatSchema = z.union([
	z.literal('archidekt'),
	z.literal('cardsphere'),
	z.literal('deckBox'),
	z.literal('deckedBuilder'),
	z.literal('deckStats'),
	z.literal('helvault'),
	z.literal('manaBox'),
	z.literal('moxfield'),
	z.literal('tappedOut'),
]);

export default CollectionImportFormatSchema;
