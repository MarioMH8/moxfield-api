import { z } from 'zod';

import { AccountWishListDeckSchema } from '../account-wish-list-deck';
import { DeckViewerSchema } from '../deck-viewer';

/**
 * The account's wish list, which is a deck Moxfield keeps for every user plus
 * the signed-in viewer's state for that deck.
 */
const AccountWishListSchema = z.strictObject({
	deck: AccountWishListDeckSchema,
	viewerInfo: DeckViewerSchema,
});

export default AccountWishListSchema;
