import { z } from 'zod';

import { BoardCardSchema } from '../board-card';
import { CardSchema } from '../card';

/**
 * Answer of `POST /v4/decks/{id}/{board}/cards/{cardId}/move-to/{targetBoard}`:
 * the card as it is left on both boards, how many copies remain on the source
 * board and the bracket Moxfield recalculated. A source board that the move
 * emptied carries no card, so `sourceDeckCard` is absent then.
 */
const DeckCardMoveSchema = z.strictObject({
	autoBracket: z.number().nullish(),
	bracket: z.number().nullish(),
	companionIsMissing: z.boolean(),
	destinationQuantity: z.number(),
	ignoreBrackets: z.boolean().nullish(),
	newMainCardId: z.number().nullish(),
	sourceDeckCard: BoardCardSchema.nullish(),
	sourceQuantity: z.number(),
	targetDeckCard: BoardCardSchema.nullish(),
	tokens: z.array(CardSchema).nullish(),
	userBracket: z.number().nullish(),
});

export default DeckCardMoveSchema;
