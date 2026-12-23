import { z } from 'zod';

/**
 * Answer of the collection imports (`POST /v1/collections/import-deck`,
 * `/import-file` and `/import-profile`). Each failed line reports the line
 * number, the message and the original text.
 */
const CollectionImportTypeSchema = z.strictObject({
	errors: z.array(
		z.strictObject({
			errorMessage: z.string(),
			lineNumber: z.number(),
			originalText: z.string(),
		})
	),
	isSuccessful: z.boolean(),
	totalImportedCount: z.number(),
});

export default CollectionImportTypeSchema;
