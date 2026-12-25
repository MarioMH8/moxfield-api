import { z } from 'zod';

/**
 * The language of one collection item. `code` is the value the collection table
 * shows; `name` is the display name the language picker uses, so it is
 * optional: an item may carry only the id and the code.
 */
const CollectionLanguageSchema = z.strictObject({
	code: z.string(),
	id: z.string(),
	name: z.string().nullish(),
});

export default CollectionLanguageSchema;
