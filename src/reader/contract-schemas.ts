import { z } from 'zod';

import type { ContractSchemas } from '../api/contracts';
import {
	CardSchema,
	CommanderCardsSchema,
	DeckCardFilterSchema,
	DeckCommentsSchema,
	DeckHistorySchema,
	DeckListSchema,
	DeckPrimerSchema,
	DeckSearchSchema,
	HubSearchSchema,
	UserProfileSchema,
	UserSearchSchema,
	UserTopSchema,
} from '../schema';

const CardsNamedSchema = z.object({ cards: z.array(CardSchema) });

const CONTRACT_SCHEMAS: ContractSchemas = {
	cardsNamedFindByName: CardsNamedSchema,
	commanderCards: CommanderCardsSchema,
	deckListComments: DeckCommentsSchema,
	deckListFilter: DeckCardFilterSchema,
	deckListFindById: DeckListSchema,
	deckListHistory: DeckHistorySchema,
	deckListPrimer: DeckPrimerSchema,
	deckListReplies: DeckCommentsSchema,
	deckSearchSearch: DeckSearchSchema,
	deckSearchSearchTop: DeckSearchSchema,
	hubsList: HubSearchSchema,
	usersFindById: UserProfileSchema,
	usersSearch: UserSearchSchema,
	usersTop: UserTopSchema,
};

export default CONTRACT_SCHEMAS;
