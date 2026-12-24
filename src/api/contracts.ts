import type {
	AccountContextType,
	AccountWishListType,
	AnonymousStartupType,
	AuthorType,
	BoardCardType,
	BookmarksType,
	CardEditionType,
	CardNamedResultType,
	CardPricePointType,
	CardRulingType,
	CardScanType,
	CardSearchResultType,
	CardTagNamesType,
	CardTagPageType,
	CardTagRenameResultType,
	CardType,
	CheapestPrintingsType,
	CollectionDownloadToken,
	CollectionImportType,
	CollectionItemType,
	CollectionSearchType,
	CommanderCardsType,
	CuratedDeckCreatedType,
	CuratedDeckDecksPageType,
	CuratedDeckDetailType,
	CuratedDeckListPageType,
	CuratedDeckViewerType,
	DeckAuthorRequestsType,
	DeckBracketType,
	DeckBulkEditResultType,
	DeckBulkEditType,
	DeckCardEditionResultType,
	DeckCardFilterType,
	DeckCardFinishResultType,
	DeckCardMoveType,
	DeckCardMutationType,
	DeckCardRemovalType,
	DeckCardUpdateResultType,
	DeckCloneResultType,
	DeckCommandersType,
	DeckCommentsType,
	DeckCommentType,
	DeckCreateType,
	DeckEdhrecType,
	DeckFolderListType,
	DeckFolderType,
	DeckHistoryType,
	DeckImportType,
	DeckListType,
	DeckOverviewType,
	DeckPrimerType,
	DeckRemotePreviewType,
	DeckSearchType,
	DeckUpdateResultType,
	DeckViewerType,
	HubSearchType,
	LikeCountType,
	NotificationPage,
	NotificationPreferenceType,
	PackageListType,
	PackageSearchType,
	PersonalDeckSearchType,
	PreferredPrintingPageType,
	PreferredPrintingType,
	PublicCollectionSearchType,
	RecentTagsType,
	SetType,
	TournamentDetailType,
	TournamentPageType,
	TradeBinderSearchType,
	TradeBinderType,
	UnreadNotificationCountType,
	UserBlockedEntryType,
	UserDashboardType,
	UserFollowsMapType,
	UserMutedEntryType,
	UserProfileType,
	UserRelationPageType,
	UserSearchType,
	UserSummaryType,
	UserTopType,
} from '../schemas/types';

/**
 * Response type of every endpoint. Its keys are what the API classes hand to
 * the `ResponseReader`, the only seam between the default entrypoint (parses
 * JSON) and `moxfield-api/strict` (validates with zod).
 */
interface ContractMap {
	accountDeleteBanner: undefined;
	accountDeleteProfileImage: undefined;
	accountLogout: undefined;
	accountLogoutEverywhere: undefined;
	accountNotificationPreferences: NotificationPreferenceType;
	accountSetBanner: undefined;
	accountSetCollectionVisibility: undefined;
	accountSetContentPreferences: undefined;
	accountSetDateOfBirth: undefined;
	accountSetProfileImage: undefined;
	accountSetUserPreferences: undefined;
	accountSetViewSettings: undefined;
	accountStartup: AccountContextType;
	accountUpdateProfile: undefined;
	cardsById: { card: CardType };
	cardsBySet: { card: CardType };
	cardsCheapestPrintings: { cheapestPrintings: CheapestPrintingsType };
	cardsDetails: { card: CardType; editions: CardEditionType[] };
	cardsEditions: CardEditionType[];
	cardsLookup: CardType;
	cardsNamedFindByName: { cards: CardType[] };
	cardsNamedFuzzy: CardNamedResultType;
	cardsPrices: CardPricePointType[];
	cardsRulings: CardRulingType[];
	cardsScan: CardScanType;
	cardsSearch: CardSearchResultType;
	collectionAdd: CollectionItemType;
	collectionBulkMoveToTradeBinder: undefined;
	collectionBulkRemove: undefined;
	collectionBulkRemoveFromTradeBinder: undefined;
	collectionClear: undefined;
	collectionDownloadToken: CollectionDownloadToken;
	collectionImportDeck: CollectionImportType;
	collectionImportFile: CollectionImportType;
	collectionImportProfile: CollectionImportType;
	collectionRemove: undefined;
	collectionSearch: CollectionSearchType;
	collectionSearchPublic: PublicCollectionSearchType;
	collectionUpdate: CollectionItemType;
	commanderCards: CommanderCardsType;
	commentsDelete: undefined;
	commentsEdit: undefined;
	commentsLike: LikeCountType;
	commentsReply: DeckCommentType;
	commentsUnlike: LikeCountType;
	curatedDecksAddDeck: undefined;
	curatedDecksByUser: { curatedDeckLists: CuratedDeckListPageType };
	curatedDecksCreate: CuratedDeckCreatedType;
	curatedDecksDecks: { decks: CuratedDeckDecksPageType };
	curatedDecksDelete: undefined;
	curatedDecksGet: { curatedDeckList: CuratedDeckDetailType };
	curatedDecksLike: undefined;
	curatedDecksList: { curatedDeckLists: CuratedDeckListPageType };
	curatedDecksRemoveDeck: undefined;
	curatedDecksUnlike: undefined;
	curatedDecksUpdate: undefined;
	curatedDecksViewer: CuratedDeckViewerType;
	deckListComments: DeckCommentsType;
	deckListFilter: DeckCardFilterType;
	deckListFindById: DeckListType;
	deckListHistory: DeckHistoryType;
	deckListPrimer: DeckPrimerType;
	deckListReplies: DeckCommentsType;
	deckSearchSearch: DeckSearchType;
	deckSearchSearchTop: DeckSearchType;
	decksAcceptAuthorRequest: undefined;
	decksAddCard: DeckCardMutationType;
	decksAddComment: DeckCommentType;
	decksAddDeckToFolder: undefined;
	decksAllowEditing: undefined;
	decksAuthorRequests: DeckAuthorRequestsType;
	decksBookmark: undefined;
	decksBookmarks: BookmarksType;
	decksBulkEdit: DeckBulkEditType;
	decksClone: DeckCloneResultType;
	decksCreate: DeckCreateType;
	decksCreateFolder: DeckFolderType;
	decksDelete: undefined;
	decksDeleteFolder: undefined;
	decksEdhrec: DeckEdhrecType;
	decksExcludeColor: undefined;
	decksFolders: DeckFolderListType;
	decksImportFile: DeckImportType;
	decksImportText: DeckImportType;
	decksIncludeColor: undefined;
	decksLike: LikeCountType;
	decksList: DeckOverviewType;
	decksMoveCard: DeckCardMoveType;
	decksPin: undefined;
	decksRejectAuthorRequest: undefined;
	decksRemotePreview: DeckRemotePreviewType;
	decksRemoveAuthor: undefined;
	decksRemoveCard: DeckCardRemovalType;
	decksRemoveDeckFromFolder: undefined;
	decksReorderPins: undefined;
	decksRequestAuthor: AuthorType;
	decksResetMyViewSettings: undefined;
	decksResetViewSettings: undefined;
	decksSaveBoards: DeckBulkEditResultType;
	decksSearchBookmarked: DeckSearchType;
	decksSearchFollowed: DeckSearchType;
	decksSearchLiked: DeckSearchType;
	decksSearchPersonal: PersonalDeckSearchType;
	decksSetBracket: DeckBracketType;
	decksSetCardTags: CardTagNamesType;
	decksSetCmcOverride: undefined;
	decksSetColorIdentityOverride: undefined;
	decksSetCommanders: DeckCommandersType;
	decksSetCompanion: BoardCardType;
	decksSetEdition: DeckCardEditionResultType;
	decksSetFinish: DeckCardFinishResultType;
	decksSetManaCostOverride: undefined;
	decksSetMyViewSettings: undefined;
	decksSetPrimaryTypeOverride: undefined;
	decksSetPrimer: undefined;
	decksSetViewSettings: undefined;
	decksSetVisibility: undefined;
	decksUnbookmark: undefined;
	decksUnlike: LikeCountType;
	decksUnpin: undefined;
	decksUnsetCmcOverride: undefined;
	decksUnsetColorIdentityOverride: undefined;
	decksUnsetCompanion: undefined;
	decksUnsetManaCostOverride: undefined;
	decksUnsetPrimaryTypeOverride: undefined;
	decksUpdate: DeckUpdateResultType;
	decksUpdateCard: DeckCardUpdateResultType;
	decksUpdateFolder: DeckFolderType;
	decksUseCheapest: undefined;
	decksUseCheapestCard: CardType;
	decksUsePreferred: undefined;
	decksViewer: DeckViewerType;
	hubsList: HubSearchType;
	notificationsList: NotificationPage;
	notificationsMarkAllRead: undefined;
	notificationsSetPreferences: undefined;
	notificationsUnreadCount: UnreadNotificationCountType;
	packagesApply: undefined;
	packagesCreate: undefined;
	packagesList: PackageListType;
	packagesPin: undefined;
	packagesReorderPins: undefined;
	packagesSearch: PackageSearchType;
	packagesUnpin: undefined;
	setsGet: { cards: CardType[]; set: SetType };
	setsList: SetType[];
	setsUpcoming: SetType[];
	startupAnonymous: AnonymousStartupType;
	tagsDelete: CardTagPageType;
	tagsDeleteAll: undefined;
	tagsDeleteDeck: undefined;
	tagsDeleteGlobal: undefined;
	tagsList: CardTagPageType;
	tagsRecentCards: RecentTagsType;
	tagsRecentDeck: RecentTagsType;
	tagsRename: CardTagRenameResultType;
	tagsUpdate: undefined;
	tournamentsGet: TournamentDetailType;
	tournamentsList: TournamentPageType;
	tradeBindersCreate: TradeBinderType;
	tradeBindersDelete: undefined;
	tradeBindersGet: TradeBinderSearchType;
	tradeBindersList: TradeBinderType[];
	tradeBindersUpdate: TradeBinderType;
	usersBlock: undefined;
	usersBlocked: UserBlockedEntryType[];
	usersDashboard: UserDashboardType;
	usersFindById: UserProfileType;
	usersFollow: UserSummaryType;
	usersFollowers: UserRelationPageType;
	usersFollowing: UserRelationPageType;
	usersFollows: UserFollowsMapType;
	usersMute: undefined;
	usersMuted: UserMutedEntryType[];
	usersSearch: UserSearchType;
	usersTop: UserTopType;
	usersUnblock: undefined;
	usersUnfollow: undefined;
	usersUnmute: undefined;
	wishlistClearPreferredPrintings: undefined;
	wishlistGet: AccountWishListType;
	wishlistImportFromCollection: undefined;
	wishlistPreferredPrinting: PreferredPrintingType;
	wishlistPreferredPrintings: PreferredPrintingPageType;
	wishlistRemovePreferredPrinting: undefined;
	wishlistSetPreferredPrinting: undefined;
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
