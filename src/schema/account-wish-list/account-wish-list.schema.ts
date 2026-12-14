import { z } from 'zod';

import { DeckListSchema } from '../deck-list';

/**
 * The account's wish list, which is a deck Moxfield keeps for every user. The
 * deck has the same shape as `GET /v3/decks/all/{publicId}`.
 */
const AccountWishListSchema = z.strictObject({
	deck: DeckListSchema,
});

export default AccountWishListSchema;
