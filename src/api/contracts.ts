import type {
	AccountContextType,
	CardType,
	CommanderCardsType,
	DeckCardFilterType,
	DeckCommentsType,
	DeckFolderListType,
	DeckHistoryType,
	DeckListType,
	DeckOverviewType,
	DeckPrimerType,
	DeckSearchType,
	DeletedDecksType,
	HubSearchType,
	UserProfileType,
	UserSearchType,
	UserTopType,
} from '../schema/types';

/**
 * Response type of every endpoint. Its keys are what the API classes hand to
 * the `ResponseReader`, the only seam between the default entrypoint (parses
 * JSON) and `moxfield-api/strict` (validates with zod).
 */
interface ContractMap {
	accountLogout: undefined;
	accountLogoutEverywhere: undefined;
	accountStartup: AccountContextType;
	cardsNamedFindByName: { cards: CardType[] };
	commanderCards: CommanderCardsType;
	deckListComments: DeckCommentsType;
	deckListFilter: DeckCardFilterType;
	deckListFindById: DeckListType;
	deckListHistory: DeckHistoryType;
	deckListPrimer: DeckPrimerType;
	deckListReplies: DeckCommentsType;
	deckSearchSearch: DeckSearchType;
	deckSearchSearchTop: DeckSearchType;
	decksDeleted: DeletedDecksType;
	decksFolders: DeckFolderListType;
	decksList: DeckOverviewType;
	hubsList: HubSearchType;
	usersFindById: UserProfileType;
	usersSearch: UserSearchType;
	usersTop: UserTopType;
}

type ContractKey = keyof ContractMap;

type ContractResponse<Contract extends ContractKey> = ContractMap[Contract];

/**
 * Every contract must have exactly one schema, and the schema output must match
 * the contract response: a missing endpoint or a mismatched schema is a
 * compile error, not a response that reaches the caller unvalidated.
 */
type ContractSchemas = { [Contract in ContractKey]: { parse: (value: unknown) => ContractMap[Contract] } };

export type { ContractKey, ContractResponse, ContractSchemas };
