import { z } from 'zod';

import { CardSchema } from '../card';

/**
 * One EDHREC suggestion: the card, how strongly EDHREC recommends it for the
 * deck (`score`) and the card types Moxfield groups it under when it renders
 * the list (`info.types`).
 */
const DeckEdhrecInfoSchema = z.strictObject({
	types: z.array(z.string()),
});

const DeckEdhrecRecommendationSchema = z.strictObject({
	card: CardSchema,
	info: DeckEdhrecInfoSchema,
	score: z.number(),
});

/**
 * Answer of `POST /v2/decks/{publicId}/edhrec` and its `/for-user` variant: the
 * recommendations EDHREC returns for a Commander deck, already sorted by
 * `score` in descending order.
 */
const DeckEdhrecSchema = z.strictObject({
	recs: z.array(DeckEdhrecRecommendationSchema),
});

export default DeckEdhrecSchema;
