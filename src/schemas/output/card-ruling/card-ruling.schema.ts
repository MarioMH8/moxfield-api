import { z } from 'zod';

/**
 * One official ruling for a card. `source` is the issuer (`wotc` today) and
 * `comment` is the ruling text as published.
 */
const CardRulingSchema = z.strictObject({
	comment: z.string(),
	publishedAt: z.coerce.date(),
	source: z.string(),
});

export default CardRulingSchema;
