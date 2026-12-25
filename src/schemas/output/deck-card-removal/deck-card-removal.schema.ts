import { z } from 'zod';

import { CardSchema } from '../card';
import { CardsToTokensSchema } from '../cards-to-tokens';
import { TokenMappingsSchema } from '../token-mappings';
import { TokensToCardsSchema } from '../tokens-to-cards';

/**
 * Answer of `DELETE /v2/decks/{id}/cards/{board}/{cardId}`. Moxfield answers
 * the bracket it recalculated after removing the card plus the passive token
 * maps the deck editor keeps next to it, not the whole decklist.
 */
const DeckCardRemovalSchema = z.strictObject({
	autoBracket: z.number().nullish(),
	cardsToTokens: CardsToTokensSchema.nullish(),
	tokenMappings: TokenMappingsSchema.nullish(),
	tokens: z.array(CardSchema).nullish(),
	tokensToCards: TokensToCardsSchema.nullish(),
});

export default DeckCardRemovalSchema;
