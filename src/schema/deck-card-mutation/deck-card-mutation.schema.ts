import { z } from 'zod';

import { BoardCardSchema } from '../board-card';
import { CardSchema } from '../card';
import { CardsToTokensSchema } from '../cards-to-tokens';
import { TokenMappingsSchema } from '../token-mappings';
import { TokensToCardsSchema } from '../tokens-to-cards';

/**
 * Answer of the two mutations that change a card of a board
 * (`POST /v2/decks/{id}/cards/{board}` and
 * `PUT /v2/decks/{id}/cards/{board}/{cardId}`): the card as it is after the
 * change under `card`, the bracket Moxfield recalculated (`autoBracket`) and
 * the passive maps the deck editor keeps next to it. `tags`,
 * `preferredPrinting` and `collection` are the viewer's data for the card, so
 * they are absent when the change did not touch them.
 */
const DeckCardMutationSchema = z.strictObject({
	autoBracket: z.number().nullish(),
	card: BoardCardSchema,
	cardsToTokens: CardsToTokensSchema.nullish(),
	collection: z.array(z.unknown()).nullish(),
	preferredPrinting: z.record(z.string(), z.unknown()).nullish(),
	tags: z.record(z.string(), z.unknown()).nullish(),
	tokenMappings: TokenMappingsSchema.nullish(),
	tokens: z.array(CardSchema).nullish(),
	tokensToCards: TokensToCardsSchema.nullish(),
});

export default DeckCardMutationSchema;
