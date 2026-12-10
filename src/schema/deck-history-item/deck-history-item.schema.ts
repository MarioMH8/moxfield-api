import { z } from 'zod';

import { testStrict } from '../../helpers';
import { BoardTypeSchema } from '../board-type';
import { CardSchema } from '../card';

/**
 * One card change in a deck's history. `quantityDelta` is signed: negative
 * values are cards removed from the board, positive values are cards added.
 * `cardType` is Moxfield's card variant label (for example `normal`).
 */
const DeckHistoryItemSchema = testStrict(
	z.object({
		boardType: BoardTypeSchema,
		card: CardSchema,
		cardType: z.string(),
		quantityDelta: z.number(),
		updatedAtUtc: z.coerce.date(),
	})
);

export default DeckHistoryItemSchema;
