import { z } from 'zod';

/**
 * Where a collection item lives: a paper collection, Magic Online or Arena.
 */
const CollectionGameSchema = z.union([z.literal('paper'), z.literal('mtgo'), z.literal('arena')]);

export default CollectionGameSchema;
