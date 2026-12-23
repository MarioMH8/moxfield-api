import { z } from 'zod';

import { nonEmptyString } from '../internal';

/**
 * Collection card ids for the bulk operations. Each id is the `id` field of a
 * collection item from `collection.search()`, not a card or printing id.
 */
const CollectionBulkOptionsSchema = z.strictObject({
	collectionCardIds: z.array(nonEmptyString).min(1).describe('Collection card ids from collection.search().'),
});

export default CollectionBulkOptionsSchema;
