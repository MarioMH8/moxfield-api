import { z } from 'zod';

import type { ContractSchemas } from '../api/contracts';
import {
	AccountContextSchema,
	BookmarksSchema,
	CardSchema,
	CommanderCardsSchema,
	DeckBulkEditSchema,
	DeckCardFilterSchema,
	DeckCommentsSchema,
	DeckCreateSchema,
	DeckFolderListSchema,
	DeckHistorySchema,
	DeckListSchema,
	DeckOverviewSchema,
	DeckPrimerSchema,
	DeckRemotePreviewSchema,
	DeckSearchSchema,
	DeckViewerSchema,
	HubSearchSchema,
	PersonalDeckSearchSchema,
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
	decksBookmarks: BookmarksSchema,
	decksBulkEdit: DeckBulkEditSchema,
	decksClone: DeckListSchema,
	decksCreate: DeckCreateSchema,
	deckSearchSearch: DeckSearchSchema,
	deckSearchSearchTop: DeckSearchSchema,
	decksFolders: DeckFolderListSchema,
	decksList: DeckOverviewSchema,
	decksRemotePreview: DeckRemotePreviewSchema,
	decksSearchBookmarked: DeckSearchSchema,
	decksSearchFollowed: DeckSearchSchema,
	decksSearchLiked: DeckSearchSchema,
	decksSearchPersonal: PersonalDeckSearchSchema,
	decksViewer: DeckViewerSchema,
	hubsList: HubSearchSchema,
	usersFindById: UserProfileSchema,
	usersSearch: UserSearchSchema,
	usersTop: UserTopSchema,
};

export default CONTRACT_SCHEMAS;
