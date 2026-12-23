import { z } from 'zod';

import { CollectionConditionSchema } from '../../output/collection-condition';
import { CollectionGameSchema } from '../../output/collection-game';
import { FinishSchema } from '../../output/finish';
import { RaritySchema } from '../../output/rarity';
import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const sortDirection = z.union([z.literal('ascending'), z.literal('descending')]);

/**
 * Filters of both collection searches. `q` is Scryfall syntax, as the
 * collection page's own search box is, and every other value narrows the same
 * query the way the page's filter panel does.
 *
 * `searchSessionId` is echoed back by Moxfield and is what lets a consumer keep
 * asking the same search across pages; it is not something to invent.
 */
const CollectionSearchOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	cardLanguageId: z.string().optional().describe('Card language id, for example `LD58x` for English.'),
	condition: CollectionConditionSchema.optional(),
	deckId: z.string().optional().describe('Only the copies assigned to this deck.'),
	finish: FinishSchema.optional(),
	game: CollectionGameSchema.optional(),
	isAlter: z.boolean().optional(),
	isProxy: z.boolean().optional(),
	notes: z.string().optional().describe('Free-text match on the copy notes.'),
	priceMaximum: z.number().optional(),
	priceMinimum: z.number().optional(),
	pricingProvider: z.string().optional().describe('Provider code the prices and totals are quoted for.'),
	q: z.string().optional().describe('Scryfall-style card query.'),
	rarity: RaritySchema.optional(),
	searchSessionId: z.string().optional().describe('Search session Moxfield handed out for a previous page.'),
	setId: z.string().optional(),
	sortColumn: z.string().optional().describe('Column to sort by; the collection page defaults to `cardName`.'),
	sortDirection: sortDirection.optional(),
	tradeBinderId: z.string().optional().describe('Only the copies inside this trade binder.'),
});

export default CollectionSearchOptionsSchema;
