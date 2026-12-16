import type {
	AccountContextType,
	BoardCardType,
	BookmarksType,
	CardType,
	CommanderCardsType,
	DeckBulkEditType,
	DeckCardFilterType,
	DeckCardMoveType,
	DeckCardMutationType,
	DeckCardRemovalType,
	DeckCommandersType,
	DeckCommentsType,
	DeckCommentType,
	DeckCreateType,
	DeckEdhrecType,
	DeckFolderListType,
	DeckHistoryType,
	DeckImportType,
	DeckListType,
	DeckOverviewType,
	DeckPrimerType,
	DeckRemotePreviewType,
	DeckSearchType,
	DeckViewerType,
	HubSearchType,
	LikeCountType,
	PersonalDeckSearchType,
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
	commentsDelete: undefined;
	commentsEdit: undefined;
	commentsLike: LikeCountType;
	commentsReply: DeckCommentType;
	commentsUnlike: LikeCountType;
	deckListComments: DeckCommentsType;
	deckListFilter: DeckCardFilterType;
	deckListFindById: DeckListType;
	deckListHistory: DeckHistoryType;
	deckListPrimer: DeckPrimerType;
	deckListReplies: DeckCommentsType;
	deckSearchSearch: DeckSearchType;
	deckSearchSearchTop: DeckSearchType;
	decksAddCard: DeckCardMutationType;
	decksAddComment: DeckCommentType;
	decksBookmarks: BookmarksType;
	decksBulkEdit: DeckBulkEditType;
	decksClone: DeckListType;
	decksCreate: DeckCreateType;
	decksEdhrec: DeckEdhrecType;
	decksExcludeColor: undefined;
	decksFolders: DeckFolderListType;
	decksImportFile: DeckImportType;
	decksImportText: DeckImportType;
	decksIncludeColor: undefined;
	decksLike: LikeCountType;
	decksList: DeckOverviewType;
	decksMoveCard: DeckCardMoveType;
	decksRemotePreview: DeckRemotePreviewType;
	decksRemoveCard: DeckCardRemovalType;
	decksSearchBookmarked: DeckSearchType;
	decksSearchFollowed: DeckSearchType;
	decksSearchLiked: DeckSearchType;
	decksSearchPersonal: PersonalDeckSearchType;
	decksSetCmcOverride: undefined;
	decksSetColorIdentityOverride: undefined;
	decksSetCommanders: DeckCommandersType;
	decksSetCompanion: BoardCardType;
	decksSetEdition: BoardCardType;
	decksSetFinish: BoardCardType;
	decksSetManaCostOverride: undefined;
	decksSetPrimaryTypeOverride: undefined;
	decksUnlike: LikeCountType;
	decksUnsetCmcOverride: undefined;
	decksUnsetColorIdentityOverride: undefined;
	decksUnsetCompanion: undefined;
	decksUnsetManaCostOverride: undefined;
	decksUnsetPrimaryTypeOverride: undefined;
	decksUpdateCard: DeckCardMutationType;
	decksUseCheapest: undefined;
	decksUseCheapestCard: CardType;
	decksUsePreferred: undefined;
	decksViewer: DeckViewerType;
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
