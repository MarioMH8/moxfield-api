import { z } from 'zod';

import type { ContractSchemas } from '../api/contracts';
import {
	AccountContextSchema,
	CardSchema,
	CommanderCardsSchema,
	DeckCardFilterSchema,
	DeckCommentsSchema,
	DeckFolderListSchema,
	DeckHistorySchema,
	DeckListSchema,
	DeckOverviewSchema,
	DeckPrimerSchema,
	DeckSearchSchema,
	DeletedDecksSchema,
	HubSearchSchema,
	UserProfileSchema,
	UserSearchSchema,
	UserTopSchema,
} from '../schema';

const CardsNamedSchema = z.object({ cards: z.array(CardSchema) });

const CONTRACT_SCHEMAS: ContractSchemas = {
	accountLogout: z.undefined(),
	accountLogoutEverywhere: z.undefined(),
	accountStartup: AccountContextSchema,
	cardsNamedFindByName: CardsNamedSchema,
	commanderCards: CommanderCardsSchema,
	deckListComments: DeckCommentsSchema,
	deckListFilter: DeckCardFilterSchema,
	deckListFindById: DeckListSchema,
	deckListHistory: DeckHistorySchema,
	deckListPrimer: DeckPrimerSchema,
	deckListReplies: DeckCommentsSchema,
	decksDeleted: DeletedDecksSchema,
	deckSearchSearch: DeckSearchSchema,
	deckSearchSearchTop: DeckSearchSchema,
	decksFolders: DeckFolderListSchema,
	decksList: DeckOverviewSchema,
	hubsList: HubSearchSchema,
	usersFindById: UserProfileSchema,
	usersSearch: UserSearchSchema,
	usersTop: UserTopSchema,
};

export default CONTRACT_SCHEMAS;
