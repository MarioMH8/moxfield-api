import { z } from 'zod';

import { DeckSummarySchema } from '../deck-summary';

/**
 * Every deck of the signed-in user, including private and unlisted ones.
 * `pinnedDeckIds` holds the internal deck ids in the order Moxfield returns
 * them, so it is resolved against `decks[].id`, not `decks[].publicId`.
 */
const DeckOverviewSchema = z.strictObject({
	decks: z.array(DeckSummarySchema),
	pinnedDeckIds: z.array(z.string()),
});

export default DeckOverviewSchema;
