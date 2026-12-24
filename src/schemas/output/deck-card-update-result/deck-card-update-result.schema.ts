import { z } from 'zod';

import { CardSchema } from '../card';
import { CardsToTokensSchema } from '../cards-to-tokens';
import { TokenMappingsSchema } from '../token-mappings';
import { TokensToCardsSchema } from '../tokens-to-cards';

/**
 * Answer of `PUT /v2/decks/{id}/cards/{board}/{cardId}`: Moxfield returns the
 * card's metadata under `card`, the recalculated `autoBracket` and the passive
 * token maps the deck editor keeps next to it, not the board card with its
 * quantity and overrides.
 */
const DeckCardUpdateResultSchema = z.strictObject({
	autoBracket: z.number().nullish(),
	card: CardSchema,
	cardsToTokens: CardsToTokensSchema.nullish(),
	tokenMappings: TokenMappingsSchema.nullish(),
	tokens: z.array(CardSchema).nullish(),
	tokensToCards: TokensToCardsSchema.nullish(),
});

export default DeckCardUpdateResultSchema;
