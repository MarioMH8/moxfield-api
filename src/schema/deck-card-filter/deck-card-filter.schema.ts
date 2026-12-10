import { z } from 'zod';

/**
 * Response of the in-deck card filter: a bare array of card ids (Moxfield card
 * ids, the same value as `card.id`), with no pagination wrapper.
 */
const DeckCardFilterSchema = z.array(z.string());

export default DeckCardFilterSchema;
