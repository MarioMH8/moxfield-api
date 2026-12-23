import { z } from 'zod';

/**
 * Answer of the collection imports (`POST /v1/collections/import-deck`,
 * `/import-file` and `/import-profile`). The shape is inferred from the
 * collection import dialog: the write endpoints need a live session to record,
 * so the fixture is synthetic and `/strict` reports a drift here.
 */
const CollectionImportTypeSchema = z.strictObject({
	errors: z.array(z.string()),
	totalImportedCount: z.number(),
});

export default CollectionImportTypeSchema;
