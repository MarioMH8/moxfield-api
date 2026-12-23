import { nonEmptyString } from '../internal';
import CollectionBulkOptionsSchema from './collection-bulk-options.schema';

/**
 * Bulk move target: the collection card ids plus the internal id of the trade
 * binder they move into (the `id` field of `tradeBinders.list()`, not its
 * `publicId`).
 */
const CollectionBulkMoveOptionsSchema = CollectionBulkOptionsSchema.extend({
	tradeBinderId: nonEmptyString.describe('Internal trade binder id from tradeBinders.list().'),
});

export default CollectionBulkMoveOptionsSchema;
