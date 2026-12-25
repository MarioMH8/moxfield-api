# Table of Contents

- [Entrypoints](#entrypoints)
- [Authenticated sessions](#authenticated-sessions)
    - [Using the file](#using-the-file)
- [Decklist](#decklist)
    - [`findById(id: string): Promise<DeckListType>`](#findbyidid-string-promisedecklisttype)
    - [`export(idOrUrl: string, format: DeckExportFormat): Promise<string>`](#exportidorurl-string-format-deckexportformat-promisestring)
    - [`comments(idOrUrl: string, options?: DeckCommentsOptions): Promise<DeckCommentsType>`](#commentsidorurl-string-options-deckcommentsoptions-promisedeckcommentstype)
    - [`replies(commentId: string, options?: DeckCommentRepliesOptions): Promise<DeckCommentsType>`](#repliescommentid-string-options-deckcommentrepliesoptions-promisedeckcommentstype)
    - [`history(idOrUrl: string, options?: DeckHistoryOptions): Promise<DeckHistoryType>`](#historyidorurl-string-options-deckhistoryoptions-promisedeckhistorytype)
    - [`filter(idOrUrl: string, query: string): Promise<DeckCardFilterType>`](#filteridorurl-string-query-string-promisedeckcardfiltertype)
    - [`primer(idOrUrl: string): Promise<DeckPrimerType>`](#primeridorurl-string-promisedeckprimertype)
- [Deck Search](#deck-search)
    - [`search(options?: DeckSearchOptions): Promise<DeckSearchType>`](#searchoptions-decksearchoptions-promisedecksearchtype)
    - [`searchTop(options: DeckSearchTopOptions): Promise<DeckSearchType>`](#searchtopoptions-decksearchtopoptions-promisedecksearchtype)
- [My Decks](#my-decks)
    - [`create(options: DeckCreateOptions): Promise<DeckCreateType>`](#createoptions-deckcreateoptions-promisedeckcreatetype)
    - [`clone(publicId: string, options: DeckCloneOptions): Promise<DeckCloneResultType>`](#clonepublicid-string-options-deckcloneoptions-promisedeckcloneresulttype)
    - [`folders(options?: DeckFoldersOptions): Promise<DeckFolderListType>`](#foldersoptions-deckfoldersoptions-promisedeckfolderlisttype)
    - [`createFolder(name: string): Promise<DeckFolderType>`](#createfoldername-string-promisedeckfoldertype)
    - [`updateFolder(folderId: string, name: string): Promise<DeckFolderType>`](#updatefolderfolderid-string-name-string-promisedeckfoldertype)
    - [`deleteFolder(folderId: string): Promise<void>`](#deletefolderfolderid-string-promisevoid)
    - [`addDeckToFolder(folderId: string, deckId: string): Promise<void>`](#adddecktofolderfolderid-string-deckid-string-promisevoid)
    - [`removeDeckFromFolder(folderId: string, deckId: string): Promise<void>`](#removedeckfromfolderfolderid-string-deckid-string-promisevoid)
    - [`importText(internalId: string, importText: string, options?: DeckImportOptions): Promise<DeckImportType>`](#importtextinternalid-string-importtext-string-options-deckimportoptions-promisedeckimporttype)
    - [`importFile(internalId: string, file: Blob, options?: DeckImportOptions): Promise<DeckImportType>`](#importfileinternalid-string-file-blob-options-deckimportoptions-promisedeckimporttype)
    - [`list(): Promise<DeckOverviewType>`](#list-promisedeckoverviewtype)
    - [`like(publicId: string): Promise<LikeCountType>`](#likepublicid-string-promiselikecounttype)
    - [`unlike(publicId: string): Promise<LikeCountType>`](#unlikepublicid-string-promiselikecounttype)
    - [`addComment(publicId: string, text: string): Promise<DeckCommentType>`](#addcommentpublicid-string-text-string-promisedeckcommenttype)
    - [`authorRequests(): Promise<DeckAuthorRequestsType>`](#authorrequests-promisedeckauthorrequeststype)
    - [`requestAuthor(deck: DeckReference, username: string): Promise<AuthorType>`](#requestauthordeck-deckreference-username-string-promiseauthortype)
    - [`acceptAuthorRequest(internalId: string): Promise<void>`](#acceptauthorrequestinternalid-string-promisevoid)
    - [`rejectAuthorRequest(internalId: string): Promise<void>`](#rejectauthorrequestinternalid-string-promisevoid)
    - [`removeAuthor(deck: DeckReference, username: string): Promise<void>`](#removeauthordeck-deckreference-username-string-promisevoid)
    - [`allowEditing(deck: DeckReference): Promise<void>`](#alloweditingdeck-deckreference-promisevoid)
    - [`bookmark(internalId: string): Promise<void>`](#bookmarkinternalid-string-promisevoid)
    - [`unbookmark(internalId: string): Promise<void>`](#unbookmarkinternalid-string-promisevoid)
    - [`pin(internalId: string): Promise<void>`](#pininternalid-string-promisevoid)
    - [`unpin(internalId: string): Promise<void>`](#unpininternalid-string-promisevoid)
    - [`reorderPins(deckIds: string[]): Promise<void>`](#reorderpinsdeckids-string-promisevoid)
    - [`delete(internalId: string): Promise<void>`](#deleteinternalid-string-promisevoid)
    - [`bookmarks(internalId: string): Promise<BookmarksType>`](#bookmarksinternalid-string-promisebookmarkstype)
    - [`viewer(publicId: string): Promise<DeckViewerType>`](#viewerpublicid-string-promisedeckviewertype)
    - [`bulkEdit(publicId: string): Promise<DeckBulkEditType>`](#bulkeditpublicid-string-promisedeckbulkedittype)
    - [`searchLiked(options?: LibrarySearchOptions): Promise<DeckSearchType>`](#searchlikedoptions-librarysearchoptions-promisedecksearchtype)
    - [`searchFollowed(options?: LibrarySearchOptions): Promise<DeckSearchType>`](#searchfollowedoptions-librarysearchoptions-promisedecksearchtype)
    - [`searchPersonal(options?: LibrarySearchOptions): Promise<PersonalDeckSearchType>`](#searchpersonaloptions-librarysearchoptions-promisepersonaldecksearchtype)
    - [`searchBookmarked(options?: LibrarySearchOptions): Promise<DeckSearchType>`](#searchbookmarkedoptions-librarysearchoptions-promisedecksearchtype)
    - [`remotePreview(remoteUrl: string, options?: DeckRemotePreviewOptions): Promise<DeckRemotePreviewType>`](#remotepreviewremoteurl-string-options-deckremotepreviewoptions-promisedeckremotepreviewtype)
    - [`saveBoards(deck: DeckReference, options: DeckSaveBoardsOptions): Promise<DeckBulkEditResultType>`](#saveboardsdeck-deckreference-options-decksaveboardsoptions-promisedeckbulkeditresulttype)
    - [`update(deck: DeckReference, options: DeckUpdateOptions): Promise<DeckUpdateResultType>`](#updatedeck-deckreference-options-deckupdateoptions-promisedeckupdateresulttype)
    - [`setVisibility(deck: DeckReference, visibility: VisibilityType): Promise<void>`](#setvisibilitydeck-deckreference-visibility-visibilitytype-promisevoid)
    - [`setViewSettings(deck: DeckReference, options: DeckViewSettingsOptions): Promise<void>`](#setviewsettingsdeck-deckreference-options-deckviewsettingsoptions-promisevoid)
    - [`resetViewSettings(deck: DeckReference): Promise<void>`](#resetviewsettingsdeck-deckreference-promisevoid)
    - [`setMyViewSettings(deck: DeckReference, options: DeckViewSettingsOptions): Promise<void>`](#setmyviewsettingsdeck-deckreference-options-deckviewsettingsoptions-promisevoid)
    - [`resetMyViewSettings(deck: DeckReference): Promise<void>`](#resetmyviewsettingsdeck-deckreference-promisevoid)
    - [`setPrimer(deck: DeckReference, content: string): Promise<void>`](#setprimerdeck-deckreference-content-string-promisevoid)
    - [`setBracket(deck: DeckReference, options: DeckBracketOptions): Promise<DeckBracketType>`](#setbracketdeck-deckreference-options-deckbracketoptions-promisedeckbrackettype)
- [Deck Cards](#deck-cards)
    - [`addCard(deck: DeckReference, board: BoardTypeType, options: DeckCardAddOptions): Promise<DeckCardMutationType>`](#addcarddeck-deckreference-board-boardtypetype-options-deckcardaddoptions-promisedeckcardmutationtype)
    - [`updateCard(deck: DeckReference, board: BoardTypeType, cardId: string, options: DeckCardUpdateOptions): Promise<DeckCardUpdateResultType>`](#updatecarddeck-deckreference-board-boardtypetype-cardid-string-options-deckcardupdateoptions-promisedeckcardupdateresulttype)
    - [`removeCard(deck: DeckReference, board: BoardTypeType, cardId: string): Promise<DeckCardRemovalType>`](#removecarddeck-deckreference-board-boardtypetype-cardid-string-promisedeckcardremovaltype)
    - [`setCardTags(deck: DeckReference, cardId: string, tags: string[]): Promise<CardTagNamesType>`](#setcardtagsdeck-deckreference-cardid-string-tags-string-promisecardtagnamestype)
    - [`moveCard(deck: DeckReference, source: BoardTypeType, cardId: string, target: BoardTypeType, options: DeckCardMoveOptions): Promise<DeckCardMoveType>`](#movecarddeck-deckreference-source-boardtypetype-cardid-string-target-boardtypetype-options-deckcardmoveoptions-promisedeckcardmovetype)
    - [`setCommanders(deck: DeckReference, options: DeckCommandersOptions): Promise<DeckCommandersType>`](#setcommandersdeck-deckreference-options-deckcommandersoptions-promisedeckcommanderstype)
    - [`setCompanion(deck: DeckReference, cardId: string): Promise<BoardCardType>`](#setcompaniondeck-deckreference-cardid-string-promiseboardcardtype)
    - [`unsetCompanion(deck: DeckReference): Promise<void>`](#unsetcompaniondeck-deckreference-promisevoid)
    - [`setFinish(deck: DeckReference, cardId: string, finish: FinishType): Promise<DeckCardFinishResultType>`](#setfinishdeck-deckreference-cardid-string-finish-finishtype-promisedeckcardfinishresulttype)
    - [`setEdition(deck: DeckReference, cardId: string, options: DeckCardEditionOptions): Promise<DeckCardEditionResultType>`](#seteditiondeck-deckreference-cardid-string-options-deckcardeditionoptions-promisedeckcardeditionresulttype)
    - [`useCheapest(deck: DeckReference, options?: DeckCheapestOptions): Promise<void>`](#usecheapestdeck-deckreference-options-deckcheapestoptions-promisevoid)
    - [`useCheapestCard(deck: DeckReference, cardId: string, options?: DeckCheapestOptions): Promise<CardType>`](#usecheapestcarddeck-deckreference-cardid-string-options-deckcheapestoptions-promisecardtype)
    - [`usePreferred(deck: DeckReference): Promise<void>`](#usepreferreddeck-deckreference-promisevoid)
    - [`edhrec(publicDeckId: string, options?: DeckEdhrecOptions): Promise<DeckEdhrecType>`](#edhrecpublicdeckid-string-options-deckedhrecoptions-promisedeckedhrectype)
    - [`includeColor(deck: DeckReference, uniqueCardId: string): Promise<void>`](#includecolordeck-deckreference-uniquecardid-string-promisevoid)
    - [`excludeColor(deck: DeckReference, uniqueCardId: string): Promise<void>`](#excludecolordeck-deckreference-uniquecardid-string-promisevoid)
    - [`setCmcOverride(deck: DeckReference, cardId: string): Promise<void>`](#setcmcoverridedeck-deckreference-cardid-string-promisevoid)
    - [`unsetCmcOverride(deck: DeckReference, cardId: string): Promise<void>`](#unsetcmcoverridedeck-deckreference-cardid-string-promisevoid)
    - [`setManaCostOverride(deck: DeckReference, cardId: string): Promise<void>`](#setmanacostoverridedeck-deckreference-cardid-string-promisevoid)
    - [`unsetManaCostOverride(deck: DeckReference, cardId: string): Promise<void>`](#unsetmanacostoverridedeck-deckreference-cardid-string-promisevoid)
    - [`setPrimaryTypeOverride(deck: DeckReference, cardId: string): Promise<void>`](#setprimarytypeoverridedeck-deckreference-cardid-string-promisevoid)
    - [`unsetPrimaryTypeOverride(deck: DeckReference, cardId: string): Promise<void>`](#unsetprimarytypeoverridedeck-deckreference-cardid-string-promisevoid)
    - [`setColorIdentityOverride(deck: DeckReference, cardId: string, colors: ColorIdentityType[]): Promise<void>`](#setcoloridentityoverridedeck-deckreference-cardid-string-colors-coloridentitytype-promisevoid)
    - [`unsetColorIdentityOverride(deck: DeckReference, cardId: string): Promise<void>`](#unsetcoloridentityoverridedeck-deckreference-cardid-string-promisevoid)
- [Comments](#comments)
    - [`edit(commentId: string, text: string): Promise<void>`](#editcommentid-string-text-string-promisevoid)
    - [`delete(commentId: string, options?: CommentDeleteOptions): Promise<void>`](#deletecommentid-string-options-commentdeleteoptions-promisevoid)
    - [`reply(commentId: string, text: string): Promise<DeckCommentType>`](#replycommentid-string-text-string-promisedeckcommenttype)
    - [`like(commentId: string): Promise<LikeCountType>`](#likecommentid-string-promiselikecounttype)
    - [`unlike(commentId: string): Promise<LikeCountType>`](#unlikecommentid-string-promiselikecounttype)
- [Card Tags](#card-tags)
    - [`list(options?: CardTagsOptions): Promise<CardTagPageType>`](#listoptions-cardtagsoptions-promisecardtagpagetype)
    - [`update(id: string, options: CardTagUpdateOptions): Promise<void>`](#updateid-string-options-cardtagupdateoptions-promisevoid)
    - [`delete(id: string, options?: CardTagDeleteOptions): Promise<CardTagPageType>`](#deleteid-string-options-cardtagdeleteoptions-promisecardtagpagetype)
    - [`rename(oldName: string, newName: string): Promise<CardTagRenameResultType>`](#renameoldname-string-newname-string-promisecardtagrenameresulttype)
    - [`deleteAll(): Promise<void>`](#deleteall-promisevoid)
    - [`deleteGlobal(): Promise<void>`](#deleteglobal-promisevoid)
    - [`deleteDeck(internalId: string): Promise<void>`](#deletedeckinternalid-string-promisevoid)
    - [`recentCardTags(options?: PaginationOptions): Promise<RecentTagsType>`](#recentcardtagsoptions-paginationoptions-promiserecenttagstype)
    - [`recentDeckTags(internalId: string, options?: PaginationOptions): Promise<RecentTagsType>`](#recentdecktagsinternalid-string-options-paginationoptions-promiserecenttagstype)
- [My Collection](#my-collection)
    - [`add(options: CollectionAddOptions): Promise<CollectionItemType>`](#addoptions-collectionaddoptions-promisecollectionitemtype)
    - [`bulkMoveToTradeBinder(options: CollectionBulkMoveOptions): Promise<void>`](#bulkmovetotradebinderoptions-collectionbulkmoveoptions-promisevoid)
    - [`bulkRemove(options: CollectionBulkOptions): Promise<void>`](#bulkremoveoptions-collectionbulkoptions-promisevoid)
    - [`bulkRemoveFromTradeBinder(options: CollectionBulkOptions): Promise<void>`](#bulkremovefromtradebinderoptions-collectionbulkoptions-promisevoid)
    - [`clear(): Promise<void>`](#clear-promisevoid)
    - [`download(): Promise<string>`](#download-promisestring)
    - [`importDeck(publicDeckId: string, options?: CollectionImportOptions): Promise<CollectionImportType>`](#importdeckpublicdeckid-string-options-collectionimportoptions-promisecollectionimporttype)
    - [`importFile(file: Blob, options?: CollectionImportOptions): Promise<CollectionImportType>`](#importfilefile-blob-options-collectionimportoptions-promisecollectionimporttype)
    - [`importProfile(userName: string, options?: CollectionImportOptions): Promise<CollectionImportType>`](#importprofileusername-string-options-collectionimportoptions-promisecollectionimporttype)
    - [`remove(id: string): Promise<void>`](#removeid-string-promisevoid)
    - [`search(options?: CollectionSearchOptions): Promise<CollectionSearchType>`](#searchoptions-collectionsearchoptions-promisecollectionsearchtype)
    - [`searchPublic(publicId: string, options?: CollectionSearchOptions): Promise<PublicCollectionSearchType>`](#searchpublicpublicid-string-options-collectionsearchoptions-promisepubliccollectionsearchtype)
    - [`update(id: string, options: CollectionUpdateOptions): Promise<CollectionItemType>`](#updateid-string-options-collectionupdateoptions-promisecollectionitemtype)
- [My Wishlist](#my-wishlist)
    - [`clearPreferredPrintings(): Promise<void>`](#clearpreferredprintings-promisevoid)
    - [`get(): Promise<AccountWishListType>`](#get-promiseaccountwishlisttype)
    - [`importFromCollection(options?: PreferredPrintingsImportOptions): Promise<void>`](#importfromcollectionoptions-preferredprintingsimportoptions-promisevoid)
    - [`preferredPrinting(uniqueCardId: string): Promise<PreferredPrintingType>`](#preferredprintinguniquecardid-string-promisepreferredprintingtype)
    - [`removePreferredPrinting(uniqueCardId: string): Promise<void>`](#removepreferredprintinguniquecardid-string-promisevoid)
    - [`setPreferredPrinting(uniqueCardId: string, options: PreferredPrintingSetOptions): Promise<void>`](#setpreferredprintinguniquecardid-string-options-preferredprintingsetoptions-promisevoid)
    - [`preferredPrintings(options?: PreferredPrintingsOptions): Promise<PreferredPrintingPageType>`](#preferredprintingsoptions-preferredprintingsoptions-promisepreferredprintingpagetype)
- [My Trade Binders](#my-trade-binders)
    - [`create(options: TradeBinderCreateOptions): Promise<TradeBinderType>`](#createoptions-tradebindercreateoptions-promisetradebindertype)
    - [`update(id: string, options: TradeBinderUpdateOptions): Promise<TradeBinderType>`](#updateid-string-options-tradebinderupdateoptions-promisetradebindertype)
    - [`delete(id: string, options?: TradeBinderDeleteOptions): Promise<void>`](#deleteid-string-options-tradebinderdeleteoptions-promisevoid)
    - [`list(): Promise<TradeBinderType[]>`](#list-promisetradebindertype)
    - [`get(publicId: string, options?: CollectionSearchOptions): Promise<TradeBinderSearchType>`](#getpublicid-string-options-collectionsearchoptions-promisetradebindersearchtype)
- [Curated Lists](#curated-lists)
    - [`list(options?: CuratedDeckListOptions): Promise<CuratedDeckListPageType>`](#listoptions-curateddecklistoptions-promisecurateddecklistpagetype)
    - [`byUser(username: string, options?: CuratedDeckListOptions): Promise<CuratedDeckListPageType>`](#byuserusername-string-options-curateddecklistoptions-promisecurateddecklistpagetype)
    - [`get(id: string): Promise<CuratedDeckDetailType>`](#getid-string-promisecurateddeckdetailtype)
    - [`decks(id: string, options?: PaginationOptions): Promise<CuratedDeckDecksPageType>`](#decksid-string-options-paginationoptions-promisecurateddeckdeckspagetype)
    - [`viewer(id: string): Promise<CuratedDeckViewerType>`](#viewerid-string-promisecurateddeckviewertype)
    - [`addDeck(id: string, options: CuratedDeckAddDeckOptions): Promise<void>`](#adddeckid-string-options-curateddeckadddeckoptions-promisevoid)
    - [`removeDeck(id: string, deckId: string): Promise<void>`](#removedeckid-string-deckid-string-promisevoid)
    - [`like(id: string): Promise<void>`](#likeid-string-promisevoid)
    - [`unlike(id: string): Promise<void>`](#unlikeid-string-promisevoid)
    - [`create(options: CuratedDeckCreateOptions): Promise<CuratedDeckCreatedType>`](#createoptions-curateddeckcreateoptions-promisecurateddeckcreatedtype)
    - [`update(id: string, options: CuratedDeckUpdateOptions): Promise<void>`](#updateid-string-options-curateddeckupdateoptions-promisevoid)
    - [`delete(id: string): Promise<void>`](#deleteid-string-promisevoid)
- [Anonymous startup](#anonymous-startup)
    - [`anonymous(): Promise<AnonymousStartupType>`](#anonymous-promiseanonymousstartuptype)
- [My Account](#my-account)
    - [`startup(): Promise<AccountContextType>`](#startup-promiseaccountcontexttype)
    - [`notificationPreferences(): Promise<NotificationPreferenceType>`](#notificationpreferences-promisenotificationpreferencetype)
    - [`setProfileImage(file: Blob): Promise<void>`](#setprofileimagefile-blob-promisevoid)
    - [`deleteProfileImage(): Promise<void>`](#deleteprofileimage-promisevoid)
    - [`setBanner(file: Blob): Promise<void>`](#setbannerfile-blob-promisevoid)
    - [`deleteBanner(): Promise<void>`](#deletebanner-promisevoid)
    - [`setDateOfBirth(dateOfBirth: string): Promise<void>`](#setdateofbirthdateofbirth-string-promisevoid)
    - [`setCollectionVisibility(collectionVisibility: VisibilityType): Promise<void>`](#setcollectionvisibilitycollectionvisibility-visibilitytype-promisevoid)
    - [`setContentPreferences(matureContentPref: string): Promise<void>`](#setcontentpreferencesmaturecontentpref-string-promisevoid)
    - [`setViewSettings(settings: AccountViewSettingsType): Promise<void>`](#setviewsettingssettings-accountviewsettingstype-promisevoid)
    - [`setUserPreferences(preferences: Record<string, boolean | number | string>): Promise<void>`](#setuserpreferencespreferences-recordstring-boolean--number--string-promisevoid)
    - [`updateProfile(options: ProfileUpdateOptions): Promise<void>`](#updateprofileoptions-profileupdateoptions-promisevoid)
    - [`logout(): Promise<void>`](#logout-promisevoid)
    - [`logoutEverywhere(): Promise<void>`](#logouteverywhere-promisevoid)
- [Notifications](#notifications)
    - [`list(options?: NotificationFeedOptions): Promise<NotificationPage>`](#listoptions-notificationfeedoptions-promisenotificationpage)
    - [`markAllRead(): Promise<void>`](#markallread-promisevoid)
    - [`setPreferences(preferences: NotificationPreferenceType): Promise<void>`](#setpreferencespreferences-notificationpreferencetype-promisevoid)
    - [`unreadCount(): Promise<UnreadNotificationCountType>`](#unreadcount-promiseunreadnotificationcounttype)
- [Cards](#cards)
    - [`byId(id: string): Promise<CardType>`](#byidid-string-promisecardtype)
    - [`bySet(set: string, collectorNumber: string | number): Promise<CardType>`](#bysetset-string-collectornumber-string--number-promisecardtype)
    - [`cheapestPrintings(uniqueCardIds: string[]): Promise<CheapestPrintingsType>`](#cheapestprintingsuniquecardids-string-promisecheapestprintingstype)
    - [`details(id: string): Promise<{ card: CardType; editions: CardEditionType[] }>`](#detailsid-string-promise-card-cardtype-editions-cardeditiontype)
    - [`editions(uniqueCardId: string): Promise<CardEditionType[]>`](#editionsuniquecardid-string-promisecardeditiontype)
    - [`lookup(options: CardLookupOptions): Promise<CardType>`](#lookupoptions-cardlookupoptions-promisecardtype)
    - [`named(fuzzy: string, options?: CardNamedOptions): Promise<CardType>`](#namedfuzzy-string-options-cardnamedoptions-promisecardtype)
    - [`prices(id: string): Promise<CardPricePointType[]>`](#pricesid-string-promisecardpricepointtype)
    - [`rulings(uniqueCardId: string): Promise<CardRulingType[]>`](#rulingsuniquecardid-string-promisecardrulingtype)
    - [`scan(name: string, options?: CardScanOptions): Promise<CardScanType>`](#scanname-string-options-cardscanoptions-promisecardscantype)
    - [`search(query: string, options?: CardSearchOptions): Promise<CardSearchType>`](#searchquery-string-options-cardsearchoptions-promisecardsearchtype)
- [Cards Named](#cards-named)
    - [`findByName(q: string, count?: number): Promise<{ cards: CardType[] }>`](#findbynameq-string-count-number-promise-cards-cardtype)
    - [`findFirstByName(q: string): Promise<CardType | undefined>`](#findfirstbynameq-string-promisecardtype--undefined)
- [Users](#users)
    - [`blocked(): Promise<UserBlockedEntryType[]>`](#blocked-promiseuserblockedentrytype)
    - [`muted(): Promise<UserMutedEntryType[]>`](#muted-promiseusermutedentrytype)
    - [`block(username: string): Promise<void>`](#blockusername-string-promisevoid)
    - [`unblock(id: string): Promise<void>`](#unblockid-string-promisevoid)
    - [`mute(username: string): Promise<void>`](#muteusername-string-promisevoid)
    - [`unmute(username: string): Promise<void>`](#unmuteusername-string-promisevoid)
    - [`follow(username: string): Promise<UserSummaryType>`](#followusername-string-promiseusersummarytype)
    - [`unfollow(username: string): Promise<void>`](#unfollowusername-string-promisevoid)
    - [`followers(userName: string, options?: PaginationOptions): Promise<UserRelationPageType>`](#followersusername-string-options-paginationoptions-promiseuserrelationpagetype)
    - [`following(userName: string, options?: PaginationOptions): Promise<UserRelationPageType>`](#followingusername-string-options-paginationoptions-promiseuserrelationpagetype)
    - [`dashboard(options?: UserDashboardOptions): Promise<UserDashboardType>`](#dashboardoptions-userdashboardoptions-promiseuserdashboardtype)
    - [`follows(): Promise<UserFollowsMapType>`](#follows-promiseuserfollowsmaptype)
    - [`findById(username: string): Promise<UserProfileType>`](#findbyidusername-string-promiseuserprofiletype)
    - [`search(filter: string, options?: UserSearchOptions): Promise<UserSearchType>`](#searchfilter-string-options-usersearchoptions-promiseusersearchtype)
    - [`top(): Promise<UserTopType>`](#top-promiseusertoptype)
- [Hubs](#hubs)
    - [`list(options?: HubListOptions): Promise<HubSearchType>`](#listoptions-hublistoptions-promisehubsearchtype)
- [Sets](#sets)
    - [`get(code: string): Promise<{ set: SetType; cards: CardType[] }>`](#getcode-string-promise-set-settype-cards-cardtype)
    - [`list(): Promise<SetType[]>`](#list-promisesettype)
    - [`upcoming(): Promise<SetType[]>`](#upcoming-promisesettype)
- [Tournaments](#tournaments)
    - [`get(id: string): Promise<TournamentDetailType>`](#getid-string-promisetournamentdetailtype)
    - [`list(options?: TournamentListOptions): Promise<TournamentPageType>`](#listoptions-tournamentlistoptions-promisetournamentpagetype)
- [Packages](#packages)
    - [`search(view?: PackageSearchView, options?: PackageSearchOptions): Promise<PackageSearchType>`](#searchview-packagesearchview-options-packagesearchoptions-promisepackagesearchtype)
    - [`list(): Promise<PackageListType>`](#list-promisepackagelisttype)
    - [`create(options: PackageCreateOptions): Promise<void>`](#createoptions-packagecreateoptions-promisevoid)
    - [`apply(publicId: string, deckPublicId: string): Promise<void>`](#applypublicid-string-deckpublicid-string-promisevoid)
    - [`pin(packageId: string): Promise<void>`](#pinpackageid-string-promisevoid)
    - [`unpin(packageId: string): Promise<void>`](#unpinpackageid-string-promisevoid)
    - [`reorderPins(packageIds: string[]): Promise<void>`](#reorderpinspackageids-string-promisevoid)
- [Commander](#commander)
    - [`gameChangers(): Promise<CardType[]>`](#gamechangers-promisecardtype)
    - [`extraTurns(): Promise<CardType[]>`](#extraturns-promisecardtype)
    - [`massLandDenial(): Promise<CardType[]>`](#masslanddenial-promisecardtype)
- [MCP server](#mcp-server)
- [Running outside a browser](#running-outside-a-browser)
    - [Cloudflare-friendly defaults](#cloudflare-friendly-defaults)
- [MCP Phase 5 tools](#mcp-phase-5-tools)
    - [MCP user relation tools](#mcp-user-relation-tools)
    - [MCP user relation write tools](#mcp-user-relation-write-tools)
    - [MCP notification write tools](#mcp-notification-write-tools)
    - [MCP profile write tools](#mcp-profile-write-tools)

## Entrypoints

`moxfield-api` and `moxfield-api/strict` expose the same classes, methods, types and options. They differ in whether responses are validated at runtime:

| Entrypoint | Dependencies | Response handling |
| --- | --- | --- |
| `moxfield-api` | none | Parses JSON and casts it to the published types; a field Moxfield changes or renames reaches you with a type that no longer matches the payload. |
| `moxfield-api/strict` | optional peer `zod` | Validates inputs and every response against the schema for its endpoint, throwing `ZodError` when they do not match. |
| `moxfield-api/schemas` | optional peer `zod` | Exports the input and output Zod schemas and their generated types; it does not create an API client. |

```typescript
import MoxfieldApi from 'moxfield-api';

const api = new MoxfieldApi();
```

```typescript
import MoxfieldApi from 'moxfield-api/strict';

const api = new MoxfieldApi();
```

```typescript
import { DeckCreateOptionsSchema, DeckListSchema } from 'moxfield-api/schemas';

const creation = DeckCreateOptionsSchema.safeParse({ format: 'commander', name: 'Deck', visibility: 'public' });
const response = DeckListSchema.safeParse({});
```

Timestamps such as `createdAtUtc` or `released_at` are `Date` objects in both entries: the default entry rebuilds them while parsing JSON, the strict one does it through `z.coerce.date()`.

In `moxfield-api/strict`, inputs are validated with the input contracts before a request is sent. Existing defensive checks still run first, so their `TypeError` and `RangeError` messages are preserved; validation issues that only the schema catches (unknown option fields, invalid enums or ranges, and mistyped option values) throw a `ZodError`. The default `moxfield-api` entrypoint remains permissive and does not import Zod at runtime.

`moxfield-api/schemas` is built as an independent entry so its Zod values and declarations never leak into the default or strict entrypoints. It requires the optional `zod` peer dependency, the same one `moxfield-api/strict` uses; the default `moxfield-api` entrypoint stays dependency-free. The input schemas are pure validators (`src/schemas/input/`) and the response schemas live in `src/schemas/output/`; both sides are also available as generated types.

All entrypoints also export every API option type (`MoxfieldApiOptions`, `PaginationOptions`, `DeckReference`, the `Deck*Options` types and the options of the other modules) alongside the response types, so callers can type their own wrappers without reaching into internal modules.

## Authenticated sessions

The endpoints that need an account (the deck library via `decks.list()`, private
decks, and the private surfaces that follow) answer `401` to an anonymous request.
Pass the session captured from a real sign-in:

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: {
    // Receives the rotated refresh token; see "Rotation" below.
    onRefresh: token => persist(token),
    // Value of the `refresh_token_<userId>` cookie.
    refreshToken: 'b42ef10a-…',
    // `user_id` from the sign-in response.
    userId: 'APbWA',
  },
});
```

Every request then carries `Authorization: Bearer <access_token>` and
`X-Session-User: <user_id>`, unless that request already sets `Authorization`
itself. Without a session, a `401` throws `UnauthenticatedMoxfieldError`.

The sign-in cannot be automated. Moxfield protects `POST /v2/account/token` with
a single-use Cloudflare Turnstile token that only a person can produce in a
browser, so the session is captured once, from the browser, and reused:

- `accessToken` is a JWT that lasts **15 minutes** (`expiration` tells you when).
  It is enough for a short script:

  ```typescript
  const moxfield = new MoxfieldApi({
    auth: { accessToken: 'eyJ…', expiration: new Date('2026-12-14T10:48:04Z'), userId: 'APbWA' },
  });
  ```
- `refreshToken` is the `refresh_token_<userId>` cookie and lasts **30 days**.
  With it the library renews the bearer token by itself, on the next request or
  after a `401`, and retries the request once. Concurrent requests share a single
  refresh.
- **Rotation**: Moxfield rotates the refresh cookie on refresh and keeps the
  previous value valid only for a short grace window. The library stores the new
  value and reports it through `onRefresh`, so persist it; if you do not, the
  next process starts with a token that is about to die.

Signing in is a human step: Moxfield protects `POST /v2/account/token` with a
single-use Cloudflare Turnstile challenge. The package does not ship a login
CLI; capture the session once from your browser's DevTools:

1. Sign in to `https://moxfield.com` in your browser and open the DevTools.
2. In **Application → Cookies → `https://moxfield.com`** (or in the `set-cookie`
   header of the `POST /v2/account/token` response in the Network panel), find
   the `refresh_token_<userId>` cookie. Its value is `refreshToken` and the
   suffix `<userId>` is `userId`.
3. Optionally copy `access_token` and `user_id` from the sign-in response
   (`access_token` is the short-lived bearer token, `user_id` is the same id).
4. Write the JSON below to `$XDG_CONFIG_HOME/moxfield-api/auth.json`
   (`~/.config/moxfield-api/auth.json` by default; on Windows
   `%APPDATA%\moxfield-api\auth.json`) with mode `600`:
```json
{
  "refreshToken": "b42ef10a-…",
  "userId": "APbWA",
  "accessToken": "eyJ…"
}
```

`userId` and `refreshToken` are required; `accessToken` is optional and the
`capturedAt`/`username` extras are ignored by `MoxfieldAuthOptions`. The stored
`accessToken` may already be expired: the client renews it on the next `401`.
Do not paste these values into issues, logs or fixtures.

### Using the file

Read it once at startup and let `onRefresh` write the rotated token back, or the
session dies at the first renewal:

```typescript
import { chmodSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

import MoxfieldApi from 'moxfield-api';

const file = path.join(homedir(), '.config', 'moxfield-api', 'auth.json');
const auth = JSON.parse(readFileSync(file, 'utf8')) as { refreshToken: string; userId: string };

const moxfield = new MoxfieldApi({
  auth: {
    ...auth,
    onRefresh: token => {
      writeFileSync(file, JSON.stringify({ ...auth, refreshToken: token }, undefined, 2));
      chmodSync(file, 0o600);
    },
  },
});
```

Outside a browser, pass a Cloudflare-capable `fetcher` as well: the global
`fetch` is answered with `403 text/html` (see
[Running outside a browser](#running-outside-a-browser)). Keep the browser
closed while the script runs, or copy the values again: the app and the library
share one rotating token and invalidate each other.

The `moxfield-api-mcp` binary reads the same file automatically (override it
with `MOXFIELD_AUTH_FILE` or `--auth-file <path>`), keeps the session in memory
for the lifetime of the server and writes the rotated refresh token back with
`onRefresh` atomically and with mode `0600`. Without a file it starts in public
mode; tools that need a session return an actionable authentication error.
Delete the file to remove every trace; no password is stored and none is handed
to this package.

## Decklist

Methods on `moxfield.deckList`. Every method that takes an `idOrUrl` accepts a
public deck id (`oEWXWHM5eEGMmopExLWRCA`) or a deck URL
(`https://moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA`).

### `findById(id: string): Promise<DeckListType>`

Fetches a deck by its public Moxfield id or a full deck URL. The URL form
accepts `moxfield.com` and `www.moxfield.com`; anything that is not a Moxfield
deck URL is forwarded unchanged. An unknown deck throws a `MoxfieldError` with
status `404`.

- **Endpoint**: `GET /v3/decks/all/{publicId}`
- **Response type**: [DeckListType](./src/schemas/output/deck-list/deck-list.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const decklist = await moxfield.deckList.findById('https://moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA'); // OR oEWXWHM5eEGMmopExLWRCA
```

### `export(idOrUrl: string, format: DeckExportFormat): Promise<string>`

Returns a deck in one of the text formats Moxfield generates for its export/import buttons. Accepts a public deck id or a deck URL, like `findById`. The raw `text/plain` body is returned verbatim, with no parsing.

The deck is resolved first because the export endpoint needs the deck's `exportId`, so each call costs two requests.

- **Endpoint**: `GET /v2/decks/all/{publicId}/export`
- **Response type**: `string`

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const plaintext = await moxfield.deckList.export('https://moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA', 'plaintext');
const arena = await moxfield.deckList.export('oEWXWHM5eEGMmopExLWRCA', 'mtga');
```

| Format | Description |
|---|---|
| `full` | Includes set and collector number |
| `plaintext` | Default plaintext list (`1 Card Name`) |
| `mtga` | Magic: The Gathering Arena import format |
| `mtgo` | Magic Online import format |

An unsupported format is rejected before any request is made. An unknown deck, or a deck without an export id, throws a `MoxfieldError` with status `404`.

### `comments(idOrUrl: string, options?: DeckCommentsOptions): Promise<DeckCommentsType>`

Fetches one page of a deck's comments. Accepts a public deck id or a deck URL, like `findById`. The page has the same pagination shape as the other paginated helpers (`pageNumber`, `pageSize`, `totalPages`, `totalResults`, `data`).

`replyCount` controls how many replies each comment carries inline. Replies are comments themselves and are typed recursively (`DeckCommentType.replies`), but Moxfield omits the `replies` array on replies embedded this way; it is present (possibly empty) on top-level comments and on replies fetched with `replies()`.

- **Endpoint**: `GET /v1/decks/all/{publicId}/comments`
- **Response type**: [DeckCommentsType](./src/schemas/output/deck-comments/deck-comments.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const page = await moxfield.deckList.comments('oEWXWHM5eEGMmopExLWRCA', {
  pageNumber: 1,
  pageSize: 25,
  replyCount: 3,
  sortDirection: 'descending',
});

for (const comment of page.data) {
  console.log(comment.createdByUser.userName, comment.text, comment.replyCount);

  const replies = comment.replies ?? [];
  for (const reply of replies) {
    console.log('  ↳', reply.text);
  }
}
```
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Comments per page, 1–100 (Moxfield caps larger values at 100) |
| `replyCount` | `number` | Replies embedded in each comment |
| `sortDirection` | `'ascending' \| 'descending'` | Comment order |

### `replies(commentId: string, options?: DeckCommentRepliesOptions): Promise<DeckCommentsType>`

Fetches one page of every reply to a single comment, with the same paginated shape as `comments`.

- **Endpoint**: `GET /v1/comments/{commentId}/replies`
- **Response type**: [DeckCommentsType](./src/schemas/output/deck-comments/deck-comments.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const replies = await moxfield.deckList.replies('rKGXb', { pageNumber: 1, pageSize: 25 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Replies per page, 1–100 |

### `history(idOrUrl: string, options?: DeckHistoryOptions): Promise<DeckHistoryType>`

Fetches one page of the deck's change history. Each entry has `boardType`, `quantityDelta` (signed: negative means removed), `cardType`, `updatedAtUtc` and a full `card` (`CardType`).

- **Endpoint**: `GET /v2/decks/all/{publicId}/history`
- **Response type**: [DeckHistoryType](./src/schemas/output/deck-history/deck-history.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const history = await moxfield.deckList.history('oEWXWHM5eEGMmopExLWRCA', {
  boardFilter: 'mainboard',
  pageNumber: 1,
  pageSize: 50,
});

for (const entry of history.data) {
  console.log(entry.quantityDelta, entry.card.name, entry.updatedAtUtc);
}
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Entries per page, 1–100 |
| `boardFilter` | `BoardTypeType` | Restrict to one board (e.g. `mainboard`, `sideboard`) |

### `filter(idOrUrl: string, query: string): Promise<DeckCardFilterType>`

Runs a Scryfall-style query inside a deck and returns the matching card ids as a bare `string[]`; there is no pagination. An empty (or blank) query is rejected client-side because Moxfield answers it with `400`.

- **Endpoint**: `GET /v2/decks/all/{publicId}/filter`
- **Response type**: [DeckCardFilterType](./src/schemas/output/deck-card-filter/deck-card-filter.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const creatureIds = await moxfield.deckList.filter('oEWXWHM5eEGMmopExLWRCA', 't:creature');

const deck = await moxfield.deckList.findById('oEWXWHM5eEGMmopExLWRCA');
const creatures = Object.values(deck.boards.mainboard.cards).filter(entry => creatureIds.includes(entry.card.id));
```

### `primer(idOrUrl: string): Promise<DeckPrimerType>`

Fetches the deck primer: the author's long-form markdown plus `lastUpdatedAtUtc` and `lastUpdatedByUser`. `content` is an empty string when the deck has no primer.

Accepts a public deck id or deck URL, like `findById`, but the primer endpoint is keyed by the deck's **internal** id (`DeckListType.id`). The deck is resolved first to read that id, so each call costs two requests.

- **Endpoint**: `GET /v1/decks/{internalId}/primer`
- **Response type**: [DeckPrimerType](./src/schemas/output/deck-primer/deck-primer.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const primer = await moxfield.deckList.primer('oEWXWHM5eEGMmopExLWRCA');

console.log(primer.lastUpdatedByUser.displayName);
console.log(primer.content);
```

## Deck Search

Methods on `moxfield.deckSearch`.

### `search(options?: DeckSearchOptions): Promise<DeckSearchType>`

Single-page wrapper around the Moxfield deck search endpoint. Returns the API response as-is, including its pagination metadata.

`q` is an alias for `deckName` (the API does not support free-text `q`), and `deckName` wins when both are given. `sfw` selects the safe-for-work endpoint; it defaults to `true`.

- **Endpoint**: `GET /v2/decks/search-sfw` (`GET /v2/decks/search` when `sfw: false`)
- **Response type**: [DeckSearchType](./src/schemas/output/deck-search/deck-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

// Single page
const results = await moxfield.deckSearch.search({ fmt: 'commander', pageSize: 20 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |
| `sfw` | `boolean` | Use `/v2/decks/search-sfw` (default `true`); set to `false` for the unfiltered endpoint |
| `fmt` | `string` | Format filter (e.g. `commander`, `standard`) |
| `q` | `string` | Alias for `deckName` — Moxfield has no free-text `q` parameter, so `q` filters by deck name. Ignored when `deckName` is set |
| `deckName` | `string` | Filter by deck name |
| `filter` | `string` | Free-text filter forwarded to Moxfield (exact syntax undocumented) |
| `board` | `string` | Restrict results to a board (e.g. `mainboard`, `commanders`) |
| `hubName` | `string` | Filter by hub name |
| `authorUserNames` | `string[]` | Filter by one or more author usernames |
| `commanderCardId` | `string` | Filter by commander card ID |
| `cardId` | `string` | Filter by contained card ID |
| `partnerCardId` | `string` | Filter by partner card ID |
| `companionCardId` | `string` | Filter by companion card ID |
| `commanderSignatureSpellCardId` | `string` | Filter by the commander's signature spell card ID |
| `partnerSignatureSpellCardId` | `string` | Filter by the partner's signature spell card ID |
| `includePinned` | `boolean` | Whether to include pinned decks |
| `showIllegal` | `boolean` | Whether to include decks that are illegal in their format |
| `sort` | `'mostLiked' \| 'mostViewed' \| 'recent'` | Convenience sort shorthand |
| `sortType` | `'colors' \| 'comments' \| 'created' \| 'deckBracket' \| 'format' \| 'likes' \| 'updated' \| 'views'` | Sort field (case-insensitive) |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |
| `minBracket` | `number` | Minimum bracket filter |
| `maxBracket` | `number` | Maximum bracket filter |

### `searchTop(options: DeckSearchTopOptions): Promise<DeckSearchType>`

Aggregates up to `limit` results across multiple pages of the search endpoint. The returned pagination metadata describes the first page fetched; `data` contains the aggregated, truncated result set.

Accepts every filter of `search()` except `pageNumber`, plus `limit` and `pageSize`.

- **Endpoint**: `GET /v2/decks/search-sfw` (`GET /v2/decks/search` when `sfw: false`), one request per page
- **Response type**: [DeckSearchType](./src/schemas/output/deck-search/deck-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

// Auto-paginate — fetches as many pages as needed to return 150 results
const bulk = await moxfield.deckSearch.searchTop({ fmt: 'commander', limit: 150 });

// Filter by commander card, sorted by most liked
const ozaiDecks = await moxfield.deckSearch.searchTop({
  commanderCardId: 'b5Xg6',
  fmt: 'commander',
  limit: 50,
  sort: 'mostLiked',
});
```

| Option | Type | Description |
|---|---|---|
| `limit` | `number` | Total results to return, auto-paginating as needed |
| `pageSize` | `number` | Results per page (default: `min(limit, 100)`) |

> **Pagination cap:** Moxfield caps `totalResults` at `10000` for every search, so `searchTop` cannot paginate beyond that many results.

## My Decks

Methods on `moxfield.decks`. Every read needs a session and throws `UnauthenticatedMoxfieldError` without `auth`; the identifier a method takes is either the internal `decks[].id` from `list()` or the `publicId`, as each entry notes. The mutating methods (`create()`) need a session for the same reason and never send an anonymous request.

### `create(options: DeckCreateOptions): Promise<DeckCreateType>`

Creates a deck for the signed-in account. `name`, `format` and `visibility` are required; every other field the deck editor sends is optional and an `undefined` one is left out of the body instead of serialized as `null`. The answer carries the `publicId` of the new deck, how many cards it imported (`totalImportedCount`), the cards per board (`boardSummary.boardCounts`, omitting the boards Moxfield does not include) and the lines Moxfield could not resolve (`errors`). When the request includes `importText` (or board text), it also carries the full new deck under `deck`; an empty deck omits it.

- **Endpoint**: `POST /v3/decks`
- **Response type**: [DeckCreateType](./src/schemas/output/deck-create/deck-create.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const created = await moxfield.decks.create({
  commanderCardId: 'L39zN',
  format: 'commander',
  importText: '1 Sol Ring\n1 Command Tower',
  name: 'Thallid tribal',
  pricingProvider: 'cardkingdom',
  visibility: 'private',
});

const deck = await moxfield.deckList.findById(created.publicId);
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | Deck name; trimmed and required |
| `format` | `string` | Moxfield format identifier (`commander`, `modern`, …) |
| `visibility` | `'public' \| 'unlisted' \| 'private' \| 'deleted'` | Who can see the deck |
| `commanderCardId` | `string` | Printing id of the commander, not its `uniqueCardId` |
| `partnerCardId` | `string` | Printing id of the partner commander |
| `commanderSignatureSpellCardId` / `partnerSignatureSpellCardId` | `string` | Signature spell printings for oathbreaker decks |
| `importText` | `string` | Decklist text to import into the new deck |
| `mainboard` / `sideboard` / `maybeboard` | `string` | Decklist text per board |
| `pricingProvider` | `string` | Affiliate used to price the deck (`cardkingdom`, `cardmarket`, …) |
| `setId` | `string` | Moxfield set id the deck belongs to, when it is a package |
| `deckFolderId` | `string` | Folder that receives the deck |
| `usePrefPrintings` | `boolean` | Resolve the cards with the viewer's preferred printings |

### `clone(publicId: string, options: DeckCloneOptions): Promise<DeckCloneResultType>`

Clones a public deck into the signed-in account. `publicId` is the id in the deck URL — the same one `deckList.findById()` takes — and the clone gets the `name` you pass. The answer carries the new deck's internal `id` and `publicId`; read the full deck with `deckList.findById(clone.publicId)`.

- **Endpoint**: `POST /v2/decks/{publicId}/clone`
- **Response type**: [DeckCloneResultType](./src/schemas/output/deck-clone-result/deck-clone-result.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const clone = await moxfield.decks.clone('oEWXWHM5eEGMmopExLWRCA', {
  includePrimer: true,
  name: 'My copy',
});

const deck = await moxfield.deckList.findById(clone.publicId);
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | Name of the clone; trimmed and required |
| `includePrimer` | `boolean` | Copy the primer too (default: `false`) |
| `includeTags` | `boolean` | Copy the author tags too (default: `false`) |

### `folders(options?: DeckFoldersOptions): Promise<DeckFolderListType>`

Lists the folders of the signed-in account with the same pagination metadata as the other paginated helpers (`pageNumber`, `pageSize`, `totalPages`, `totalResults`). Each folder carries its `id`, the full path in `name` (`Commander/Precons`) and its timestamps (`createdAtUtc`, `lastUpdatedAtUtc`).

- **Endpoint**: `GET /v1/deck-folders`
- **Response type**: [DeckFolderListType](./src/schemas/output/deck-folder-list/deck-folder-list.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const folders = await moxfield.decks.folders({ pageSize: 50 });

const precons = folders.data.find(folder => folder.name === 'Commander/Precons');
```

| Option | Type | Description |
|---|---|---|
| `filter` | `string` | Case-insensitive substring match on the folder name (`Comm` finds `Commander` and `Commander/Precons`); a blank filter lists every folder |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Folders per page, 1–100 |

### `createFolder(name: string): Promise<DeckFolderType>`

Creates a folder (`POST /v1/deck-folders`). `name` is the full path (`Commander/Precons` for a nested folder), trimmed and required; Moxfield returns the created folder.

- **Endpoint**: `POST /v1/deck-folders`
- **Response type**: [Deck[FolderType](./src/schemas/output/folder/folder.types.ts)](./src/schemas/output/deck-folder/deck-folder.types.ts)

```typescript
const folder = await moxfield.decks.createFolder('Commander/Precons');
```

### `updateFolder(folderId: string, name: string): Promise<DeckFolderType>`

Renames a folder (`PUT /v1/deck-folders/{folderId}`) and returns the updated folder.

- **Endpoint**: `PUT /v1/deck-folders/{folderId}`
- **Response type**: [Deck[FolderType](./src/schemas/output/folder/folder.types.ts)](./src/schemas/output/deck-folder/deck-folder.types.ts)

```typescript
const renamed = await moxfield.decks.updateFolder(folder.id, 'Commander/Precons 2026');
```

### `deleteFolder(folderId: string): Promise<void>`

Deletes a folder (`DELETE /v1/deck-folders/{folderId}`). Moxfield answers without a body.

- **Endpoint**: `DELETE /v1/deck-folders/{folderId}`
- **Response type**: `void`

```typescript
await moxfield.decks.deleteFolder(folder.id);
```

### `addDeckToFolder(folderId: string, deckId: string): Promise<void>`

Adds a deck to a folder (`POST /v1/deck-folders/{folderId}/decks/{deckId}`). `folderId` is a folder `id` from `decks.folders()` and `deckId` the internal deck id from `decks.list()`.

- **Endpoint**: `POST /v1/deck-folders/{folderId}/decks/{deckId}`
- **Response type**: `void`

```typescript
await moxfield.decks.addDeckToFolder(folder.id, deck.id);
```

### `removeDeckFromFolder(folderId: string, deckId: string): Promise<void>`

Removes a deck from a folder (`DELETE /v1/deck-folders/{folderId}/decks/{deckId}`), with `folderId` and `deckId` from `decks.folders()` and `decks.list()` respectively.

- **Endpoint**: `DELETE /v1/deck-folders/{folderId}/decks/{deckId}`
- **Response type**: `void`

```typescript
const folder = await moxfield.decks.createFolder('Commander/Precons');
await moxfield.decks.addDeckToFolder(folder.id, deck.id);
await moxfield.decks.removeDeckFromFolder(folder.id, deck.id);
await moxfield.decks.deleteFolder(folder.id);
```

### `importText(internalId: string, importText: string, options?: DeckImportOptions): Promise<DeckImportType>`

Imports decklist text into an existing deck: the same text the bulk edit textarea holds, one card per line. `internalId` is the internal `decks[].id` from `decks.list()` — not the `publicId`. The answer is the deck as it is after the import, plus `isSuccessful`, `totalImportedCount`, `errors`, `boardSummary.boardCounts` and the deck's `publicId`, so a second read is unnecessary; a partial import still answers `isSuccessful: true`.

- **Endpoint**: `POST /v3/decks/{internalId}/import`
- **Response type**: [DeckImportType](./src/schemas/output/deck-import/deck-import.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const { deck } = await moxfield.decks.importText('GoaeQ', '1 Sol Ring\n1 Command Tower', {
  replaceAll: true,
});

const cards = Object.keys(deck.boards.mainboard?.cards ?? {}).length;
```

| Option | Type | Description |
|---|---|---|
| `pricingProvider` | `string` | Affiliate used to price the imported cards |
| `replaceAll` | `boolean` | Replace every board instead of appending (default: `false`) |
| `usePrefPrintings` | `boolean` | Resolve the cards with the viewer's preferred printings (default: `true`) |

### `importFile(internalId: string, file: Blob, options?: DeckImportOptions): Promise<DeckImportType>`

Imports a decklist file (`.txt`, `.dek`, …) into an existing deck. The body is `multipart/form-data` with the file under the `file` field and the options travel as query parameters; the library sends the file with its `File.name` when it has one and falls back to `deck.txt` for a bare `Blob`, and does not set the `Content-Type` header so `fetch` can write the multipart boundary itself. `internalId` is the internal `decks[].id` from `decks.list()`.

- **Endpoint**: `POST /v3/decks/{internalId}/import-file`
- **Response type**: [DeckImportType](./src/schemas/output/deck-import/deck-import.types.ts)

```typescript
import { readFile } from 'node:fs/promises';

import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const file = new Blob([await readFile('deck.txt')], { type: 'text/plain' });
const { deck } = await moxfield.decks.importFile('GoaeQ', file, { pricingProvider: 'cardkingdom' });
```

The options are the same as `importText()`.

| Option | Type | Description |
|---|---|---|
| `pricingProvider` | `string` | Affiliate used to price the imported cards |
| `replaceAll` | `boolean` | Replace every board instead of appending (default: `false`) |
| `usePrefPrintings` | `boolean` | Resolve cards with preferred printings (default: `true`) |

### `list(): Promise<DeckOverviewType>`

Fetches every deck of the signed-in account in one request, **including private and unlisted decks** that an anonymous request cannot see.

- **Endpoint**: `GET /v3/decks`
- **Response type**: [DeckOverviewType](./src/schemas/output/deck-overview/deck-overview.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const { decks, pinnedDeckIds } = await moxfield.decks.list();

const pinned = pinnedDeckIds.map(id => decks.find(deck => deck.id === id)).filter(deck => deck !== undefined);
```

`pinnedDeckIds` references `decks[].id` (the deck's internal id), not `decks[].publicId`, and keeps the order Moxfield returns them in; `isPinned` is the same fact per deck. Each deck carries its `folder` (`id` and the full path in `name`), its `visibility` and the same summary fields the deck search returns. To read the cards of one of those decks, pass its `publicId` to `deckList.findById`.

### `like(publicId: string): Promise<LikeCountType>`

Likes one public deck (`POST /v1/decks/all/{publicId}/like`). `publicId` is the id in the deck URL, the same one `deckList.findById()` takes; the answer is `{ likeCount }`. Needs `auth`.

- **Endpoint**: `POST /v1/decks/all/{publicId}/like`
- **Auth**: required
- **Response type**: [LikeCountType](./src/schemas/output/like-count/like-count.types.ts)

```typescript
const liked = await moxfield.decks.like('oEWXWHM5eEGMmopExLWRCA');
console.log(liked.likeCount);
```

### `unlike(publicId: string): Promise<LikeCountType>`

Removes the like from one public deck (`POST /v1/decks/all/{publicId}/unlike`); the answer is `{ likeCount }`. Needs `auth`.

- **Endpoint**: `POST /v1/decks/all/{publicId}/unlike`
- **Auth**: required
- **Response type**: [LikeCountType](./src/schemas/output/like-count/like-count.types.ts)

```typescript
const unliked = await moxfield.decks.unlike('oEWXWHM5eEGMmopExLWRCA');
console.log(unliked.likeCount);
```

### `addComment(publicId: string, text: string): Promise<DeckCommentType>`

Adds a comment to one public deck (`POST /v1/decks/all/{publicId}/comments`). `publicId` is the id in the deck URL; the text is trimmed and required; the answer is the new comment. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `POST /v1/decks/all/{publicId}/comments`
- **Response type**: [DeckCommentType](./src/schemas/output/deck-comment/deck-comment.types.ts)

```typescript
await moxfield.decks.addComment('oEWXWHM5eEGMmopExLWRCA', 'Great deck');
```

### `authorRequests(): Promise<DeckAuthorRequestsType>`

Lists the pending co-author requests of the signed-in account (`GET /v2/decks/author-requests`). Each item carries the `deck` and the `user` who asked to become an author. Needs `auth`; without a session Moxfield answers `401` and this throws `UnauthenticatedMoxfieldError`.

- **Endpoint**: `GET /v2/decks/author-requests`
- **Response type**: [DeckAuthorRequestsType](./src/schemas/output/deck-author-requests/deck-author-requests.types.ts)

```typescript
const requests = await moxfield.decks.authorRequests();
console.log(requests.length);
```

### `requestAuthor(deck: DeckReference, username: string): Promise<AuthorType>`

Sends a co-author request (`POST /v2/decks/{id}/authors/{username}/request`) with the deck's `X-Public-Deck-ID` and `X-Deck-Version`. The answer is the invited user's `AuthorType`.

- **Endpoint**: `POST /v2/decks/{id}/authors/{username}/request`
- **Response type**: [AuthorType](./src/schemas/output/author/author.types.ts)

```typescript
const invited = await moxfield.decks.requestAuthor(handle, 'friend');
console.log(invited.userName);
```

### `acceptAuthorRequest(internalId: string): Promise<void>`

Accepts the pending co-author request of one deck (`POST /v2/decks/{id}/authors/requests/accept`). Moxfield answers without a body and the request needs `auth`.

- **Endpoint**: `POST /v2/decks/{id}/authors/requests/accept`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.acceptAuthorRequest('GoaeQ');
```

### `rejectAuthorRequest(internalId: string): Promise<void>`

Rejects the pending co-author request of one deck (`POST /v2/decks/{id}/authors/requests/reject`). Moxfield answers without a body and the request needs `auth`.

- **Endpoint**: `POST /v2/decks/{id}/authors/requests/reject`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.rejectAuthorRequest('GoaeQ');
```

### `removeAuthor(deck: DeckReference, username: string): Promise<void>`

Removes one co-author (`DELETE /v2/decks/{id}/authors/{username}`) with the deck headers.

- **Endpoint**: `DELETE /v2/decks/{id}/authors/{username}`
- **Response type**: `void`

```typescript
await moxfield.decks.removeAuthor(handle, 'friend');
```

### `allowEditing(deck: DeckReference): Promise<void>`

Lets the other authors edit the deck (`POST /v2/decks/{id}/authors-editing-opt-in`) with the deck headers.

- **Endpoint**: `POST /v2/decks/{id}/authors-editing-opt-in`
- **Response type**: `void`

```typescript
const pending = await moxfield.decks.authorRequests();
await moxfield.decks.acceptAuthorRequest(pending[0].deck.id);
await moxfield.decks.requestAuthor(handle, 'friend');
await moxfield.decks.allowEditing(handle);
```

```typescript
await moxfield.decks.allowEditing(handle);
```

### `bookmark(internalId: string): Promise<void>`

Adds the bookmark of one deck (`POST /v1/deck-bookmarks/{id}`). `internalId` is the internal `decks[].id` from `decks.list()`; a blank id is rejected before sending. Needs `auth` and answers without a body.

- **Endpoint**: `POST /v1/deck-bookmarks/{id}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.bookmark('GoaeQ');
```

### `unbookmark(internalId: string): Promise<void>`

Removes the bookmark of one deck (`DELETE /v1/deck-bookmarks/{id}`). `internalId` is the internal `decks[].id`; a blank id is rejected before sending. Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /v1/deck-bookmarks/{id}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.unbookmark('GoaeQ');
```

### `pin(internalId: string): Promise<void>`

Pins one deck (`POST /decks/pins/{id}`). `internalId` is the internal `decks[].id`; a blank id is rejected before sending. Needs `auth` and answers without a body.

- **Endpoint**: `POST /decks/pins/{id}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.pin('GoaeQ');
```

### `unpin(internalId: string): Promise<void>`

Unpins one deck (`DELETE /decks/pins/{id}`). `internalId` is the internal `decks[].id`; a blank id is rejected before sending. Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /decks/pins/{id}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.unpin('GoaeQ');
```

### `reorderPins(deckIds: string[]): Promise<void>`

Rewrites the pinned order (`PUT /decks/pins/order`) with `{ deckIds }`. Every entry must be a non-empty string; Moxfield answers without a body.

- **Endpoint**: `PUT /decks/pins/order`
- **Response type**: `void`

```typescript
await moxfield.decks.pin('GoaeQ');
await moxfield.decks.reorderPins(['GoaeQ', 'deck-02']);
await moxfield.decks.unpin('GoaeQ');
await moxfield.decks.bookmark('GoaeQ');
await moxfield.decks.unbookmark('GoaeQ');
```

### `delete(internalId: string): Promise<void>`

Deletes one deck of the signed-in account (`DELETE /v1/decks/{id}`).
`internalId` is the internal `decks[].id` from `decks.list()`; a blank id is
rejected before sending. Moxfield answers without a body, so list the library
again to see the deletion. Needs `auth`; without a session it throws
`UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `DELETE /v1/decks/{id}`
- **Response type**: `void`

```typescript
await moxfield.decks.delete('GoaeQ');
```

### `bookmarks(internalId: string): Promise<BookmarksType>`

Lists the bookmark lists (Moxfield calls them "lists") that contain one deck, one page at a time. `internalId` is the internal `decks[].id` from `decks.list()` — not the `publicId`. The page carries the usual pagination metadata, and each list has its `id`, `name`, `description`, `deckCount`, `visibility`, owner and timestamps.

- **Endpoint**: `GET /v2/decks/all/{internalId}/bookmarks`
- **Response type**: [BookmarksType](./src/schemas/output/bookmarks/bookmarks.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const { decks } = await moxfield.decks.list();
const deck = decks.at(0);

if (deck !== undefined) {
  const lists = await moxfield.decks.bookmarks(deck.id);
  const names = lists.data.map(list => list.name);
}
```

### `viewer(publicId: string): Promise<DeckViewerType>`

Reads the signed-in viewer's state for one deck: `isOwner`, `isLiked`, `isPinned` and `isBookmarked`, plus the `tags`, `preferredPrintings` and `collection` maps the deck page reads (passed through as records). `publicId` is the same id `deckList.findById()` takes.

- **Endpoint**: `GET /v2/decks/all/{publicId}/viewer`
- **Response type**: [DeckViewerType](./src/schemas/output/deck-viewer/deck-viewer.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const viewer = await moxfield.decks.viewer('deck-01-public');

const isMine = viewer.isOwner;
const alreadySaved = viewer.isBookmarked;
```

### `bulkEdit(publicId: string): Promise<DeckBulkEditType>`

Reads the bulk edit view of one deck. `boards` maps each board type to its decklist text — exactly what the bulk edit textarea shows — and the flags (`pricingProvider`, `allowMultiplePrintings`, `usePrefPrintings`, `ignoreFlavorNames`) choose how the editor resolves printings. Moxfield omits the commander and partner boards from `boards`, even when deck counters include them; read the full deck for those cards. `publicId` is the `decks[].publicId` from `decks.list()`.

- **Endpoint**: `GET /v2/decks/{publicId}/bulk-edit`
- **Response type**: [DeckBulkEditType](./src/schemas/output/deck-bulk-edit/deck-bulk-edit.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const bulk = await moxfield.decks.bulkEdit('deck-01-public');

const mainboardText = bulk.boards.mainboard ?? '';
```

### `searchLiked(options?: LibrarySearchOptions): Promise<DeckSearchType>`

Runs the personal search of the decks the signed-in account liked. It is a normal deck search page: the items and the pagination metadata are the same `deckSearch.search()` returns.

- **Endpoint**: `GET /v2/decks/liked/search`
- **Response type**: [DeckSearchType](./src/schemas/output/deck-search/deck-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const liked = await moxfield.decks.searchLiked({ pageSize: 20 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |

### `searchFollowed(options?: LibrarySearchOptions): Promise<DeckSearchType>`

Runs the personal search of the decks the signed-in account follows. Returns the same page shape as `searchLiked()`.

- **Endpoint**: `GET /v2/decks/followed/search`
- **Response type**: [DeckSearchType](./src/schemas/output/deck-search/deck-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const followed = await moxfield.decks.searchFollowed({ pageNumber: 2, pageSize: 20 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |

### `searchPersonal(options?: LibrarySearchOptions): Promise<PersonalDeckSearchType>`

Searches the decks of the signed-in account itself. Unlike `decks.list()`, which returns the whole library in one payload, this is a paginated search page; unlike the other personal searches, each item also carries the `folder` the deck lives in.

- **Endpoint**: `GET /v2/decks/personal/search`
- **Response type**: [Personal[DeckSearchType](./src/schemas/output/deck-search/deck-search.types.ts)](./src/schemas/output/personal-deck-search/personal-deck-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const mine = await moxfield.decks.searchPersonal({ pageSize: 50 });

const foldered = mine.data.filter(deck => deck.folder !== undefined);
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |

### `searchBookmarked(options?: LibrarySearchOptions): Promise<DeckSearchType>`

Searches the decks the signed-in account bookmarked. Returns the same page shape as `searchLiked()`.

- **Endpoint**: `GET /v1/decks/bookmarked/search`
- **Response type**: [DeckSearchType](./src/schemas/output/deck-search/deck-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const bookmarked = await moxfield.decks.searchBookmarked();
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |

### `remotePreview(remoteUrl: string, options?: DeckRemotePreviewOptions): Promise<DeckRemotePreviewType>`

Reads a deck hosted on a site Moxfield can import from (Archidekt is the recorded one) and returns it flattened into decklist text per board, so you can review it before creating anything. It does not need a session: nothing is written. Moxfield answers `400` for an unsupported host or for a moxfield.com URL, because those are already Moxfield decks.

- **Endpoint**: `POST /v2/decks/remote-preview`
- **Response type**: [DeckRemotePreviewType](./src/schemas/output/deck-remote-preview/deck-remote-preview.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const preview = await moxfield.decks.remotePreview('https://archidekt.com/decks/1', {
  pricingProvider: 'cardkingdom',
});

const commander = preview.commander?.name;
const mainboard = preview.mainboard;
```

| Option | Type | Description |
|---|---|---|
| `pricingProvider` | `string` | Affiliate used to price the preview; Moxfield picks its default when omitted |

The answer carries `name`, `format`, the decklist text per board (`mainboard`, `sideboard`, `maybeboard`, `attractions`, `stickers`), the `commander` (`name`, `cardId` and `finish`, or `null` when the deck has none), the `provider` it came from (`provider`, `siteName`, `siteUrl` and `deckUrl`) and the lines Moxfield could not resolve (`errors`).

### `saveBoards(deck: DeckReference, options: DeckSaveBoardsOptions): Promise<DeckBulkEditResultType>`

Replaces every board of the deck with decklist text
(`PUT /v3/decks/{publicId}/bulk-edit`). `boards` maps each board type to its
decklist text, exactly as `decks.bulkEdit()` returns it; at least one board is
required and an empty string clears that board. The request sends the deck
handle's `X-Public-Deck-ID` and `X-Deck-Version`, and the answer carries
`isSuccessful` plus the updated `deck`. Needs `auth`; without a session it
throws `UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `PUT /v3/decks/{publicId}/bulk-edit`
- **Response type**: [DeckBulkEditResultType](./src/schemas/output/deck-bulk-edit-result/deck-bulk-edit-result.types.ts)

```typescript
const result = await moxfield.decks.saveBoards(handle, {
  boards: { mainboard: '1 Island\n1 Counterspell\n', sideboard: '1 Negate\n' },
});
if (result.isSuccessful) {
  console.log(result.deck?.version, result.boardSummary.boardCounts);
}
```

| Option | Type | Description |
|---|---|---|
| `boards` | `Partial<Record<BoardTypeType, string>>` | Decklist text per board |
| `pricingProvider` | `string` | Affiliate whose prices Moxfield uses (default: `cardMarket`) |
| `usePrefPrintings` | `boolean` | Resolve with preferred printings (default: `true`) |
| `ignoreFlavorNames` | `boolean` | Ignore flavor names (default: `false`) |
| `allowMultiplePrintings` | `boolean` | Allow multiple printings per card (default: `false`) |

### `update(deck: DeckReference, options: DeckUpdateOptions): Promise<DeckUpdateResultType>`

Updates the deck settings (`PUT /v2/decks/{id}`): name, format, description,
visibility, hubs and the remaining fields the settings form sends. The request
carries `X-Public-Deck-ID` and `X-Deck-Version` from the deck handle, and the
answer carries the recalculated bracket (`bracket`, `autoBracket`), the
`exportId`, `ignoreBrackets` and the deck's `mediaLinks`, not the whole deck;
read the deck again to see its new settings. `name`, `format`, `description`
and `visibility` are required; the other fields are sent only when the caller
sets them. Needs `auth`; without a session it throws
`UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `PUT /v2/decks/{id}`
- **Response type**: [DeckUpdateResultType](./src/schemas/output/deck-update-result/deck-update-result.types.ts)

```typescript
const updated = await moxfield.decks.update(handle, {
  description: 'A tuned list',
  format: 'commander',
  hubs: ['Commander'],
  name: 'Tuned Deck',
  visibility: 'public',
});
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | Deck name; trimmed and required |
| `format` | `string` | Format as Moxfield names it (`commander`, `modern`, …) |
| `description` | `string` | Description shown under the deck name; an empty string clears it |
| `visibility` | `VisibilityType` | Who can see the deck |
| `hubs` | `string[]` | Hub names the deck belongs to |
| `mainCardId` | `string \| null` | Printing id of the thumbnail card; `null` clears it |
| `mainCardIdIsBackFace` | `boolean` | Show the back face of the main card |
| `areCommentsEnabled` | `boolean` | Enable comments (default: `true`) |
| `ignoreBrackets` | `boolean` | Ignore the automatic bracket (default: `false`) |
| `userBracket` | `number \| null` | Owner bracket, 1–5 |
| `allowPrimerClone` | `boolean` | Allow cloning the primer |
| `clearCommanders` | `boolean` | Clear the commander board (default: `true`) |
| `deckFolderId` | `string \| null` | Folder that holds the deck |
| `setId` | `string \| null` | Set the deck belongs to |

### `setVisibility(deck: DeckReference, visibility: VisibilityType): Promise<void>`

Changes who can see the deck (`PUT /v2/decks/{id}/visibility`). The request
sends the deck handle's `X-Public-Deck-ID` and `X-Deck-Version`; Moxfield
answers without a body, so read the deck again to see its new visibility. Needs
`auth`; without a session it throws `UnauthenticatedMoxfieldError` before
sending the request.

- **Endpoint**: `PUT /v2/decks/{id}/visibility`
- **Response type**: `void`

```typescript
await moxfield.decks.setVisibility(handle, 'public');
```

### `setViewSettings(deck: DeckReference, options: DeckViewSettingsOptions): Promise<void>`

Saves the deck's default view settings (`PUT /v2/decks/all/{id}/view-settings`).
The request sends the deck handle's `X-Public-Deck-ID` and `X-Deck-Version`;
Moxfield answers without a body. All nine keys of `DeckViewSettingsOptions`
(`collectionStyle`, `foilMode`, `groupBy`, `ignoreAuthorOverrides`, `sortBy`,
`useMana`, `usePrice`, `useSet`, `viewMode`) are required. Needs `auth`; without
a session it throws `UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `PUT /v2/decks/all/{id}/view-settings`
- **Response type**: `void`

```typescript
await moxfield.decks.setViewSettings(handle, {
  collectionStyle: 'arena',
  foilMode: 'animated',
  groupBy: 'type',
  ignoreAuthorOverrides: false,
  sortBy: 'name',
  useMana: true,
  usePrice: true,
  useSet: false,
  viewMode: 'table',
});
```

| Option | Type | Description |
|---|---|---|
| `collectionStyle` | `string` | Card collection style shown in the editor |
| `foilMode` | `string` | Foil display mode |
| `groupBy` | `string` | How cards are grouped |
| `ignoreAuthorOverrides` | `boolean` | Ignore the author's saved view settings |
| `sortBy` | `string` | Card sort order |
| `useMana` | `boolean` | Show mana costs next to cards |
| `usePrice` | `boolean` | Show prices next to cards |
| `useSet` | `boolean` | Show set names next to cards |
| `viewMode` | `string` | Editor layout mode (for example `table`) |

### `resetViewSettings(deck: DeckReference): Promise<void>`

Clears the deck's saved view settings
(`DELETE /v2/decks/all/{id}/view-settings`). Moxfield answers without a body.

- **Endpoint**: `DELETE /v2/decks/all/{id}/view-settings`
- **Response type**: `void`

```typescript
await moxfield.decks.resetViewSettings(handle);
```

### `setMyViewSettings(deck: DeckReference, options: DeckViewSettingsOptions): Promise<void>`

Saves the signed-in viewer's own view settings for one deck
(`PUT /v2/decks/{id}/view-settings`), with the same nine keys as
`setViewSettings()`.

- **Endpoint**: `PUT /v2/decks/{id}/view-settings`
- **Response type**: `void`

```typescript
await moxfield.decks.setMyViewSettings(handle, view);
```

| Option | Type | Description |
|---|---|---|
| `collectionStyle` | `string` | Card collection style shown in the editor |
| `foilMode` | `string` | Foil display mode |
| `groupBy` | `string` | How cards are grouped |
| `ignoreAuthorOverrides` | `boolean` | Ignore the author's saved view settings |
| `sortBy` | `string` | Card sort order |
| `useMana` | `boolean` | Show mana costs next to cards |
| `usePrice` | `boolean` | Show prices next to cards |
| `useSet` | `boolean` | Show set names next to cards |
| `viewMode` | `string` | Editor layout mode (for example `table`) |

### `resetMyViewSettings(deck: DeckReference): Promise<void>`

Clears the signed-in viewer's own view settings for one deck
(`DELETE /v2/decks/{id}/view-settings`).

- **Endpoint**: `DELETE /v2/decks/{id}/view-settings`
- **Response type**: `void`

```typescript
await moxfield.decks.resetMyViewSettings(handle);
```

### `setPrimer(deck: DeckReference, content: string): Promise<void>`

Writes the long-form markdown primer of a deck. No separate enable flag is needed: `content` travels verbatim, including an empty string, which is how a primer is cleared. `deck` is the handle `deckList.findById()` returns; the route uses its internal `id` and the request sends `X-Public-Deck-ID` and `X-Deck-Version` from the deck handle. Moxfield answers without a body, so read `deckList.primer()` again (or the deck summary's `hasPrimer` flag) to see the new timestamp. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `PUT /v1/decks/{id}/primer`
- **Response type**: `void`

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const deck = await moxfield.deckList.findById('oEWXWHM5eEGMmopExLWRCA');

await moxfield.decks.setPrimer(deck, '## Introduction\n\nPlay the commander early.');
```

### `setBracket(deck: DeckReference, options: DeckBracketOptions): Promise<DeckBracketType>`

Sets the Commander bracket of a deck (`userBracket`, 1–5) and/or the flag that makes Moxfield ignore brackets (`ignoreBrackets`). At least one of the two options is required; an `undefined` option is left out of the payload. The answer carries the recalculated `autoBracket`, the `bracket` the deck now carries, the owner `userBracket` and its `ignoreBrackets` flag. The request sends `X-Public-Deck-ID` and `X-Deck-Version` from the deck handle. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `PUT /v1/decks/{id}/bracket`
- **Response type**: [DeckBracketType](./src/schemas/output/deck-bracket/deck-bracket.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const deck = await moxfield.deckList.findById('oEWXWHM5eEGMmopExLWRCA');
const bracket = await moxfield.decks.setBracket(deck, { userBracket: 2 });

console.log(bracket.bracket, bracket.autoBracket);
```

| Option | Type | Description |
|---|---|---|
| `userBracket` | `number` | Bracket the deck declares, 1–5 |
| `ignoreBrackets` | `boolean` | Make Moxfield ignore brackets when calculating the deck bracket |

## Deck Cards

Methods on `moxfield.decks` that change the cards of a deck you own. They all
take a deck handle — the `id`, `publicId` and `version` of the deck, exactly
what `deckList.findById()` returns — and send the two optimistic-concurrency
headers the Moxfield editor sends: `X-Public-Deck-ID` names the deck and
`X-Deck-Version` the revision the change applies to. A stale `version` makes
Moxfield reject the change instead of overwriting a newer revision, so read the
deck again when you need the new one. Every method needs `auth` and throws
`UnauthenticatedMoxfieldError` before sending the request without a session.

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const deck = await moxfield.deckList.findById('oEWXWHM5eEGMmopExLWRCA');
const handle = { id: deck.id, publicId: deck.publicId, version: deck.version };
```

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Internal deck id Moxfield puts in the path |
| `publicId` | `string` | Public id sent as `X-Public-Deck-ID` |
| `version` | `number` | Revision sent as `X-Deck-Version` |

### `addCard(deck: DeckReference, board: BoardTypeType, options: DeckCardAddOptions): Promise<DeckCardMutationType>`

Adds copies of one card to a board. `board` is any board type (`mainboard`,
`sideboard`, `maybeboard`, `commanders`, …) and `options.cardId` is the printing
id, not the `uniqueCardId`. The answer carries the new board card under `card`,
the bracket Moxfield recalculated (`autoBracket`) and the passive maps the deck
editor keeps next to it (`tokens`, `tokenMappings`, `cardsToTokens`,
`tokensToCards`, `tags`, `preferredPrinting`, `collection`).

- **Endpoint**: `POST /v2/decks/{id}/cards/{board}`
- **Response type**: [DeckCardMutationType](./src/schemas/output/deck-card-mutation/deck-card-mutation.types.ts)

```typescript
const { card } = await moxfield.decks.addCard(handle, 'mainboard', {
  cardId: 'LGNXZ',
  quantity: 1,
});
```

| Option | Type | Description |
|---|---|---|
| `cardId` | `string` | Printing id of the card; trimmed and required |
| `quantity` | `number` | Copies to add, an integer between 1 and 99 |
| `finish` | `'nonFoil' \| 'foil' \| 'etched' \| 'glossy'` | Finish of the copies; omitted, Moxfield keeps the card's default |
| `usePrefPrinting` | `boolean` | Resolve the card with your preferred printing |

### `updateCard(deck: DeckReference, board: BoardTypeType, cardId: string, options: DeckCardUpdateOptions): Promise<DeckCardUpdateResultType>`

Updates the quantity and finish of one board card and, when the deck allows
multiple printings, the per-printing breakdown. `cardId` is the printing id the
board card carries, not its `uniqueCardId`; `quantity` is required and must be
between 1 and 99. The answer carries the card's metadata under `card` and the
recalculated `autoBracket`, not the whole board card, so read the
deck again to see the updated board card. Override flags and values are handled
by the separate override methods below.

- **Endpoint**: `PUT /v2/decks/{id}/cards/{board}/{cardId}`
- **Response type**: [DeckCardUpdateResultType](./src/schemas/output/deck-card-update-result/deck-card-update-result.types.ts)

```typescript
await moxfield.decks.updateCard(handle, 'mainboard', 'LGNXZ', {
  finish: 'nonFoil',
  quantity: 4,
});
```

| Option | Type | Description |
|---|---|---|
| `quantity` | `number` | Copies left on the board, an integer between 1 and 99 |
| `finish` | `'nonFoil' \| 'foil' \| 'etched' \| 'glossy'` | Finish of the copies |
| `printingData` | `DeckCardPrintingData[]` | Copies per printing (`id`, `quantity`, `finish`, `lang`, `isAlter`, `isProxy`) |

### `removeCard(deck: DeckReference, board: BoardTypeType, cardId: string): Promise<DeckCardRemovalType>`

Removes one card from a board. `cardId` is the printing id the board card
carries, not its `uniqueCardId`. The answer is only the bracket Moxfield
recalculated, so read the deck again when you need the new decklist.

- **Endpoint**: `DELETE /v2/decks/{id}/cards/{board}/{cardId}`
- **Response type**: [DeckCardRemovalType](./src/schemas/output/deck-card-removal/deck-card-removal.types.ts)

```typescript
const { autoBracket } = await moxfield.decks.removeCard(handle, 'mainboard', 'EgDRZ');
```

### `setCardTags(deck: DeckReference, cardId: string, tags: string[]): Promise<CardTagNamesType>`

Replaces the tags of one board card (`PUT /v2/decks/{id}/cards/{cardId}/tags`). `cardId` is the printing id the board card carries. Each tag travels in the form Moxfield stores it: `#tag` for a deck tag and `#!tag` for a global one; an empty list clears every tag. The answer is the list of tags the card now carries. The request sends `X-Public-Deck-ID` and `X-Deck-Version` from the deck handle. Needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` before sending the request.

- **Endpoint**: `PUT /v2/decks/{id}/cards/{cardId}/tags`
- **Response type**: [CardTagNamesType](./src/schemas/output/card-tag-names/card-tag-names.types.ts)

```typescript
const handle = { id: deck.id, publicId: deck.publicId, version: deck.version };
const tags = await moxfield.decks.setCardTags(handle, 'LGNXZ', ['#ramp', '#!removal']);
```

### `moveCard(deck: DeckReference, source: BoardTypeType, cardId: string, target: BoardTypeType, options: DeckCardMoveOptions): Promise<DeckCardMoveType>`

Moves copies of one card from one board to another. `cardId` is the printing id
the board card carries, not its `uniqueCardId`. `quantity` travels as a query
parameter and the copies left behind stay on the source board. The answer
carries the card as it is left on both boards, how many copies remain on the
source one (`sourceQuantity`, `0` when the move emptied it), the destination
quantity (`destinationQuantity`), `newMainCardId`, `companionIsMissing` and the
bracket Moxfield recalculated.

- **Endpoint**: `POST /v4/decks/{id}/{board}/cards/{cardId}/move-to/{targetBoard}?quantity={n}`
- **Response type**: [DeckCardMoveType](./src/schemas/output/deck-card-move/deck-card-move.types.ts)

```typescript
const moved = await moxfield.decks.moveCard(handle, 'mainboard', 'EgDRZ', 'commanders', {
  quantity: 1,
});

console.log(moved.targetDeckCard?.boardType, moved.sourceQuantity);
```

| Option | Type | Description |
|---|---|---|
| `quantity` | `number` | Copies to move, an integer between 1 and 99 |
| `sourcePrintingData` | `PrintCardType[]` | Printing data the source board keeps; omitted, Moxfield derives it |
| `targetPrintingData` | `PrintCardType[]` | Printing data the target board receives; omitted, Moxfield derives it |

### `setCommanders(deck: DeckReference, options: DeckCommandersOptions): Promise<DeckCommandersType>`

Replaces the commander board of a deck: the commander, its partner and the
oathbreaker signature spells, all of them printing ids. The board is replaced
instead of patched, so at least one of `commanderCardId` and `partnerCardId` is
required. Moxfield moves the new commanders out of their other boards
(`removeNewFromOtherBoards`) and returns the deck in full under `deck`.

- **Endpoint**: `PUT /v4/decks/{id}/commanders`
- **Response type**: [DeckCommandersType](./src/schemas/output/deck-commanders/deck-commanders.types.ts)

```typescript
const { deck: updated } = await moxfield.decks.setCommanders(handle, {
  commanderCardId: 'L39zN',
  partnerCardId: 'partner-01',
});
```

| Option | Type | Description |
|---|---|---|
| `commanderCardId` | `string` | Printing id of the commander |
| `partnerCardId` | `string` | Printing id of the partner commander |
| `commanderSignatureSpellCardId` | `string` | Signature spell of the commander, for oathbreaker decks |
| `partnerSignatureSpellCardId` | `string` | Signature spell of the partner |

### `setCompanion(deck: DeckReference, cardId: string): Promise<BoardCardType>`

Fixes the companion of a deck. `cardId` is the printing id of the companion.
The answer is the companion as a board card on the `companions` board.

- **Endpoint**: `PUT /v2/decks/{id}/cards/companions`
- **Response type**: [Board[CardType](./src/schemas/output/card/card.types.ts)](./src/schemas/output/board-card/board-card.types.ts)

```typescript
const companion = await moxfield.decks.setCompanion(handle, 'LGNXZ');

console.log(companion.boardType); // 'companions'
```

### `unsetCompanion(deck: DeckReference): Promise<void>`

Clears the companion of a deck. Moxfield answers without a body, so read the
deck again when you need the decklist.

- **Endpoint**: `DELETE /v2/decks/{id}/cards/companions`
- **Response type**: `void`

```typescript
await moxfield.decks.unsetCompanion(handle);
```

### `setFinish(deck: DeckReference, cardId: string, finish: FinishType): Promise<DeckCardFinishResultType>`

Changes the finish of one board card. `cardId` is the printing id the board card
carries, not its `uniqueCardId`. The answer carries the `cardId`, the new
`finish` and its `isFoil`, `isAlter` and `isProxy` flags without a second
request.

- **Endpoint**: `POST /v2/decks/{id}/cards/{cardId}/finish`
- **Response type**: [DeckCardFinishResultType](./src/schemas/output/deck-card-finish-result/deck-card-finish-result.types.ts)

```typescript
const card = await moxfield.decks.setFinish(handle, 'LGNXZ', 'foil');
```

### `setEdition(deck: DeckReference, cardId: string, options: DeckCardEditionOptions): Promise<DeckCardEditionResultType>`

Switches the printing of one board card to a new edition. `cardId` is the
printing id of the board card and `newEditionCardId` the printing id of the new
edition, not their `uniqueCardId`; the finish travels with it so the copies keep
theirs. The answer carries the new printing under `card` and its `finish`,
`isFoil`, `isAlter` and `isProxy` flags.

- **Endpoint**: `PUT /v2/decks/{id}/cards/{cardId}/edition`
- **Response type**: [DeckCardEditionResultType](./src/schemas/output/deck-card-edition-result/deck-card-edition-result.types.ts)

```typescript
const card = await moxfield.decks.setEdition(handle, 'LGNXZ', {
  finish: 'etched',
  newEditionCardId: 'Y8PPa',
});
```

| Option | Type | Description |
|---|---|---|
| `newEditionCardId` | `string` | Printing id of the new edition; trimmed and required |
| `finish` | `'nonFoil' \| 'foil' \| 'etched' \| 'glossy'` | Finish of the copies |
| `isAlter` | `boolean` | Keep the alter flag of the printing |

### `useCheapest(deck: DeckReference, options?: DeckCheapestOptions): Promise<void>`

Repoints every card of the deck to its cheapest printing. `pricingProvider`
picks the affiliate whose prices Moxfield compares; omitted, it uses its
default. Moxfield answers without a body, so read the deck again to see the new
printings.

- **Endpoint**: `POST /v3/decks/{id}/use-cheapest`
- **Response type**: `void`

```typescript
await moxfield.decks.useCheapest(handle, { pricingProvider: 'cardkingdom' });
```

| Option | Type | Description |
|---|---|---|
| `pricingProvider` | `string` | Affiliate whose prices Moxfield compares |

### `useCheapestCard(deck: DeckReference, cardId: string, options?: DeckCheapestOptions): Promise<CardType>`

Repoints one card of the deck to its cheapest printing. `cardId` is the
printing id the board card carries, not its `uniqueCardId`. The answer is the
printing the card now carries.

- **Endpoint**: `POST /v2/decks/{id}/cards/{cardId}/use-cheapest`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)

```typescript
const card = await moxfield.decks.useCheapestCard(handle, 'EgDRZ', {
  pricingProvider: 'cardmarket',
});
```

| Option | Type | Description |
|---|---|---|
| `pricingProvider` | `string` | Affiliate whose prices Moxfield compares |

### `usePreferred(deck: DeckReference): Promise<void>`

Repoints every card of the deck to your preferred printing. Moxfield answers
without a body, so read the deck again to see the new printings.

- **Endpoint**: `POST /v3/decks/{id}/use-preferred`
- **Response type**: `void`

```typescript
await moxfield.decks.usePreferred(handle);
```

### `edhrec(publicDeckId: string, options?: DeckEdhrecOptions): Promise<DeckEdhrecType>`

Reads the EDHREC recommendations for a Commander deck. `publicDeckId` is the id
in the deck URL and the endpoint answers for any public deck, so it needs no
session; Moxfield answers `400` for a deck without commanders. The answer lists
the suggestions sorted by `score`, each with the card and the types Moxfield
groups it under. `options.forUser` asks for your own list
(`/edhrec/for-user`) instead of the deck's.

- **Endpoint**: `POST /v2/decks/{publicId}/edhrec`, `POST /v2/decks/{publicId}/edhrec/for-user`
- **Response type**: [DeckEdhrecType](./src/schemas/output/deck-edhrec/deck-edhrec.types.ts)

```typescript
const { recs } = await moxfield.decks.edhrec('oEWXWHM5eEGMmopExLWRCA', {
  excludeLands: true,
  pricingProvider: 'cardkingdom',
});

console.log(recs[0]?.card.name, recs[0]?.score);
```

| Option | Type | Description |
|---|---|---|
| `forUser` | `boolean` | Ask for the viewer's own recommendations (`/edhrec/for-user`) |
| `excludeLands` | `boolean` | Leave the land recommendations out |
| `pricingProvider` | `string` | Affiliate whose prices Moxfield shows next to each suggestion |

### `includeColor(deck: DeckReference, uniqueCardId: string): Promise<void>`

Counts one card towards the deck's colour identity (`POST /v1/decks/{id}/colors/include/{uniqueCardId}`). `uniqueCardId` is the `uniqueCardId` of the board card, not its printing id. Moxfield answers without a body.

- **Endpoint**: `POST /v1/decks/{id}/colors/include/{uniqueCardId}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.includeColor(handle, 'EgDRZ');
```

### `excludeColor(deck: DeckReference, uniqueCardId: string): Promise<void>`

Leaves one card out of the deck's colour identity (`POST /v1/decks/{id}/colors/exclude/{uniqueCardId}`). `uniqueCardId` is the `uniqueCardId` of the board card, not its printing id. Moxfield answers without a body.

- **Endpoint**: `POST /v1/decks/{id}/colors/exclude/{uniqueCardId}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.excludeColor(handle, 'EgDRZ');
```

### `setCmcOverride(deck: DeckReference, cardId: string): Promise<void>`

Turns the CMC override of one board card on (`POST /v2/decks/{id}/cards/{cardId}/use-cmc-override`). `cardId` is the printing id of the board card, not its `uniqueCardId`. Needs `auth` and answers without a body.

- **Endpoint**: `POST /v2/decks/{id}/cards/{cardId}/use-cmc-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.setCmcOverride(handle, 'EgDRZ');
```

### `unsetCmcOverride(deck: DeckReference, cardId: string): Promise<void>`

Turns the CMC override of one board card off (`DELETE /v2/decks/{id}/cards/{cardId}/use-cmc-override`). Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /v2/decks/{id}/cards/{cardId}/use-cmc-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.unsetCmcOverride(handle, 'EgDRZ');
```

### `setManaCostOverride(deck: DeckReference, cardId: string): Promise<void>`

Turns the mana-cost override of one board card on (`POST /v2/decks/{id}/cards/{cardId}/use-mana-cost-override`). Needs `auth` and answers without a body.

- **Endpoint**: `POST /v2/decks/{id}/cards/{cardId}/use-mana-cost-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.setManaCostOverride(handle, 'EgDRZ');
```

### `unsetManaCostOverride(deck: DeckReference, cardId: string): Promise<void>`

Turns the mana-cost override of one board card off (`DELETE /v2/decks/{id}/cards/{cardId}/use-mana-cost-override`). Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /v2/decks/{id}/cards/{cardId}/use-mana-cost-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.unsetManaCostOverride(handle, 'EgDRZ');
```

### `setPrimaryTypeOverride(deck: DeckReference, cardId: string): Promise<void>`

Turns the primary-type override of one board card on (`POST /v1/decks/{id}/cards/{cardId}/use-primary-type-override`). Needs `auth` and answers without a body.

- **Endpoint**: `POST /v1/decks/{id}/cards/{cardId}/use-primary-type-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.setPrimaryTypeOverride(handle, 'EgDRZ');
```

### `unsetPrimaryTypeOverride(deck: DeckReference, cardId: string): Promise<void>`

Turns the primary-type override of one board card off (`DELETE /v1/decks/{id}/cards/{cardId}/use-primary-type-override`). Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /v1/decks/{id}/cards/{cardId}/use-primary-type-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.unsetPrimaryTypeOverride(handle, 'EgDRZ');
```

### `setColorIdentityOverride(deck: DeckReference, cardId: string, colors: ColorIdentityType[]): Promise<void>`

Rewrites the colour identity override of one board card and turns it on (`PUT /v2/decks/{id}/cards/{cardId}/color-id-override`). `colors` is the identity the deck should count (`('W' | 'U' | 'B' | 'R' | 'G')[]`). Needs `auth` and answers without a body.

- **Endpoint**: `PUT /v2/decks/{id}/cards/{cardId}/color-id-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.setColorIdentityOverride(handle, 'EgDRZ', ['B', 'R']);
```

### `unsetColorIdentityOverride(deck: DeckReference, cardId: string): Promise<void>`

Turns the colour identity override of one board card off (`DELETE /v2/decks/{id}/cards/{cardId}/color-id-override`). Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /v2/decks/{id}/cards/{cardId}/color-id-override`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.decks.unsetColorIdentityOverride(handle, 'EgDRZ');
```

## Comments

Methods on `moxfield.comments` that edit, delete, reply to and react to comments. Every method needs `auth` and throws `UnauthenticatedMoxfieldError` before sending the request without a session.

### `edit(commentId: string, text: string): Promise<void>`

Edits the text of one comment (`PUT /v1/comments/{commentId}`). Moxfield answers without a body.

- **Endpoint**: `PUT /v1/comments/{commentId}`
- **Response type**: `void`

```typescript
await moxfield.comments.edit('rKGXb', 'Updated text');
```

### `delete(commentId: string, options?: CommentDeleteOptions): Promise<void>`

Deletes one comment (`DELETE /v1/comments/{commentId}`). `options.remove` travels as the `remove` query parameter when set; Moxfield answers without a body.

- **Endpoint**: `DELETE /v1/comments/{commentId}`
- **Response type**: `void`

```typescript
await moxfield.comments.delete('rKGXb', { remove: true });
```

| Option | Type | Description |
|---|---|---|
| `remove` | `boolean` | Send the `remove` query flag when defined |

### `reply(commentId: string, text: string): Promise<DeckCommentType>`

Replies to one comment (`POST /v1/comments/{commentId}/replies`) and returns the new reply comment.

- **Endpoint**: `POST /v1/comments/{commentId}/replies`
- **Response type**: [DeckCommentType](./src/schemas/output/deck-comment/deck-comment.types.ts)

```typescript
const reply = await moxfield.comments.reply('rKGXb', 'Thanks!');
console.log(reply.id);
```

### `like(commentId: string): Promise<LikeCountType>`

Likes one comment (`POST /v1/comments/{commentId}/like`) and returns `{ likeCount }`. Needs `auth`.

- **Endpoint**: `POST /v1/comments/{commentId}/like`
- **Auth**: required
- **Response type**: [LikeCountType](./src/schemas/output/like-count/like-count.types.ts)

```typescript
const liked = await moxfield.comments.like('rKGXb');
console.log(liked.likeCount);
```

### `unlike(commentId: string): Promise<LikeCountType>`

Removes the like from one comment (`POST /v1/comments/{commentId}/unlike`) and returns `{ likeCount }`. Needs `auth`.

- **Endpoint**: `POST /v1/comments/{commentId}/unlike`
- **Auth**: required
- **Response type**: [LikeCountType](./src/schemas/output/like-count/like-count.types.ts)

```typescript
const unliked = await moxfield.comments.unlike('rKGXb');
console.log(unliked.likeCount);
```

## Card Tags

Methods on `moxfield.tags`. They manage the tags attached to cards and decks from
the account settings page. Global tags apply to every deck; a deck tag belongs
to one deck. Every method needs `auth`: the mutations throw
`UnauthenticatedMoxfieldError` before sending the request without a session,
while the reads throw it when Moxfield answers `401`.

### `list(options?: CardTagsOptions): Promise<CardTagPageType>`

Lists one page of the account's card tags (`GET /card-tags`). Each item carries
its `id`, `name`, the `card` it is attached to and the `deck` that owns it
(`null` for a global tag). The page has the usual pagination metadata and the
optional `isEmpty` flag.

- **Endpoint**: `GET /card-tags`
- **Response type**: [CardTagPageType](./src/schemas/output/card-tag-page/card-tag-page.types.ts)

```typescript
const tags = await moxfield.tags.list({ deckId: deck.id, pageSize: 25 });
const ramp = tags.data.find(tag => tag.name === 'ramp');
```

| Option | Type | Description |
|---|---|---|
| `deckId` | `string` | Internal id of the deck to narrow the tags to |
| `filter` | `string` | Case-insensitive substring match on the tag or card name |
| `pricingProvider` | `string` | Affiliate used to price the tagged cards |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Tags per page, 1–100 |

### `update(id: string, options: CardTagUpdateOptions): Promise<void>`

Renames one card tag (`PUT /card-tags/{id}`). `name` is trimmed and required; a
tag that belongs to a deck sends its `deck.id` as `deckId` in the query, and a
global tag omits it. Moxfield answers without a body.

- **Endpoint**: `PUT /card-tags/{id}`
- **Response type**: `void`

```typescript
await moxfield.tags.update('tag-1', { deckId: deck.id, name: 'ramp' });
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | New tag name |
| `deckId` | `string` | Internal id of the deck that owns the tag |

### `delete(id: string, options?: CardTagDeleteOptions): Promise<CardTagPageType>`

Deletes one card tag (`DELETE /card-tags/{id}`). The query carries the filters of
the list the caller was looking at (`deckId`, `filterDeckId`, `filter`,
`pricingProvider`, `pageNumber`, `pageSize`) and the answer is the page that
replaces it.

- **Endpoint**: `DELETE /card-tags/{id}`
- **Response type**: [CardTagPageType](./src/schemas/output/card-tag-page/card-tag-page.types.ts)

```typescript
const page = await moxfield.tags.delete('tag-1', { deckId: deck.id, pageSize: 25 });
console.log(page.data.length);
```

| Option | Type | Description |
|---|---|---|
| `deckId` | `string` | Internal id of the deck whose tag is deleted |
| `filterDeckId` | `string` | Internal deck id the caller was filtering by |
| `filter` | `string` | Substring match on the tag name |
| `pricingProvider` | `string` | Affiliate used to price the tagged cards |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Page size, 1–100 |

### `rename(oldName: string, newName: string): Promise<CardTagRenameResultType>`

Renames every tag called `oldName` into `newName` (`PUT /card-tags/rename`),
across the global and deck tags. Both names are trimmed and required. The
answer carries the `renamedGlobalTagCount`, `removedGlobalTagCount`,
`renamedDeckTagCount` and `removedDeckTagCount`.

- **Endpoint**: `PUT /card-tags/rename`
- **Response type**: [CardTagRenameResultType](./src/schemas/output/card-tag-rename-result/card-tag-rename-result.types.ts)

```typescript
const renamed = await moxfield.tags.rename('ramp', 'mana ramp');
console.log(renamed.renamedDeckTagCount);
```

### `deleteAll(): Promise<void>`

Deletes every global and per-deck tag of the account (`DELETE /card-tags/all`). Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /card-tags/all`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.tags.deleteAll();
```

### `deleteGlobal(): Promise<void>`

Deletes every global tag without touching the deck tags (`DELETE /card-tags`). Needs `auth` and answers without a body.

- **Endpoint**: `DELETE /card-tags`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.tags.deleteGlobal();
```

### `deleteDeck(internalId: string): Promise<void>`

Deletes every deck-specific tag of one deck without touching its global tags (`DELETE /decks/{id}/card-tags`). `internalId` is the internal `decks[].id` from `decks.list()`; needs `auth` and answers without a body.

- **Endpoint**: `DELETE /decks/{id}/card-tags`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.tags.deleteDeck('GoaeQ');
```

### `recentCardTags(options?: PaginationOptions): Promise<RecentTagsType>`

Lists the most recent global tag names of the account (`GET /v1/cards/tags`),
one page at a time. `data` holds the tag names.

- **Endpoint**: `GET /v1/cards/tags`
- **Response type**: [RecentTagsType](./src/schemas/output/recent-tags/recent-tags.types.ts)

```typescript
const recent = await moxfield.tags.recentCardTags({ pageSize: 10 });
console.log(recent.data);
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Page size, 1–100 |

### `recentDeckTags(internalId: string, options?: PaginationOptions): Promise<RecentTagsType>`

Lists the most recent tag names of one deck (`GET /v1/decks/{id}/tags`), one
page at a time. `internalId` is the internal `decks[].id` from `decks.list()`.

- **Endpoint**: `GET /v1/decks/{id}/tags`
- **Response type**: [RecentTagsType](./src/schemas/output/recent-tags/recent-tags.types.ts)

```typescript
const suggestions = await moxfield.tags.recentDeckTags(deck.id, { pageSize: 10 });
console.log(suggestions.data);
```

```typescript
const recent = await moxfield.tags.recentDeckTags(deck.id, { pageSize: 10 });
console.log(recent.data);
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Page size, 1–100 |

## My Collection

Methods on `moxfield.collection`.

### `add(options: CollectionAddOptions): Promise<CollectionItemType>`

Adds copies of one card to the signed-in collection (`POST /v1/collections`). `cardId` is the printing id, not the `uniqueCardId`, `cardLanguageId` is the language id Moxfield requires (`LD58x` is English), and `quantity` is an integer from 1 to 99. The optional fields mirror the collection page's editor: `condition`, `finish`, `game`, `deckId`, `tradeBinderId`, `isAlter`, `isProxy`, `purchasePrice` and `notes`. `setPrefPrinting` travels as a query flag and also stores the printing as the account's preferred printing.

The answer is the new collection item, including its `id`, which `update()` and `remove()` take, plus `isFoil`, `isPrefPrinting` and `rarity`. A blank `cardId` or `cardLanguageId`, or an out-of-range `quantity`, throws before any request; without a session it throws `UnauthenticatedMoxfieldError`.

- **Endpoint**: `POST /v1/collections`
- **Auth**: required
- **Response type**: [CollectionItemType](./src/schemas/output/collection-item/collection-item.types.ts)

```typescript
const item = await moxfield.collection.add({
  cardId: '6gveR',
  cardLanguageId: 'LD58x',
  condition: 'nearMint',
  finish: 'foil',
  quantity: 2,
  setPrefPrinting: true,
});
```

| Option | Type | Description |
|---|---|---|
| `cardId` | `string` | Printing id of the card, not its `uniqueCardId` |
| `cardLanguageId` | `string` | Language id, for example `LD58x` for English |
| `quantity` | `number` | Copies to add, 1–99 |
| `condition` | `CollectionConditionType` | Condition of the copies |
| `finish` | `FinishType` | Finish of the copies |
| `game` | `CollectionGameType` | Collection the copies live in |
| `deckId` | `string` | Internal id of the deck the copies belong to |
| `tradeBinderId` | `string` | Internal id of the trade binder |
| `isAlter` | `boolean` | Whether the copies are alters |
| `isProxy` | `boolean` | Whether the copies are playtest proxies |
| `purchasePrice` | `number` | Purchase price per copy |
| `notes` | `string` | Free-text notes |
| `setPrefPrinting` | `boolean` | Also store the printing as the preferred printing |

### `bulkMoveToTradeBinder(options: CollectionBulkMoveOptions): Promise<void>`

Moves many collection items into one trade binder (`POST /v1/collections/bulk/move-to-trade-binder`). `options.collectionCardIds` is a non-empty list of collection card ids from `collection.search()`, and `options.tradeBinderId` is the internal id from `tradeBinders.list()`, not its `publicId`. A blank id or an empty list throws before any request; Moxfield answers without a body.

- **Endpoint**: `POST /v1/collections/bulk/move-to-trade-binder`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: `void`

```typescript
await moxfield.collection.bulkMoveToTradeBinder({ collectionCardIds: ['item-1'], tradeBinderId: 'binder-1' });
```

| Option | Type | Description |
|---|---|---|
| `collectionCardIds` | `string[]` | Non-empty list of collection item ids |
| `tradeBinderId` | `string` | Internal trade binder id from `tradeBinders.list()` |

### `bulkRemove(options: CollectionBulkOptions): Promise<void>`

Removes many collection items (`POST /v1/collections/bulk/remove`). `options.collectionCardIds` is a non-empty list of collection card ids from `collection.search()`; needs `auth` and answers without a body.

- **Endpoint**: `POST /v1/collections/bulk/remove`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.collection.bulkRemove({ collectionCardIds: ['item-1', 'item-2'] });
```

| Option | Type | Description |
|---|---|---|
| `collectionCardIds` | `string[]` | Non-empty list of collection item ids to remove |

### `bulkRemoveFromTradeBinder(options: CollectionBulkOptions): Promise<void>`

Removes many collection items from their trade binder while keeping them in the collection (`POST /v1/collections/bulk/remove-from-trade-binder`). Needs `auth` and answers without a body.

- **Endpoint**: `POST /v1/collections/bulk/remove-from-trade-binder`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.collection.bulkRemoveFromTradeBinder({ collectionCardIds: ['item-1', 'item-2'] });
```

| Option | Type | Description |
|---|---|---|
| `collectionCardIds` | `string[]` | Non-empty list of collection item ids to detach from their binder |

### `clear(): Promise<void>`

Clears the whole signed-in collection (`DELETE /v1/collections`). This is a destructive call with no item filter; Moxfield answers without a body.

- **Endpoint**: `DELETE /v1/collections`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: `void`

```typescript
await moxfield.collection.clear();
```

### `download(): Promise<string>`

Downloads the signed-in collection from `GET https://api.moxfield.com/v1/collections/download` and returns the body verbatim. The method first requests a short-lived download token from `POST /v1/account/token/download`, then passes it in the `access_token` query parameter with `sortColumn=cardName` and `sortDirection=ascending`; the session bearer alone is not accepted by that host. The different host is validated (`api.moxfield.com`), and only `text/plain`, `text/csv` or `application/octet-stream` responses are accepted so a Cloudflare HTML challenge is rejected as a `MoxfieldError` instead of being returned as collection data.

- **Endpoints**: `GET https://api.moxfield.com/v1/collections/download`, `POST /v1/account/token/download`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: `string`

```typescript
const csv = await moxfield.collection.download();
console.log(csv.split('\n').length);
```

### `importDeck(publicDeckId: string, options?: CollectionImportOptions): Promise<CollectionImportType>`

Imports one deck into the signed-in collection (`POST /v1/collections/import-deck`). `publicDeckId` is the deck's `publicId` from `decks.list()`, sent as Moxfield's `publicDeckId` query parameter. The shared import options travel in the query mapped to Moxfield's names: `game`, `notes`, `defaultCondition` (`condition`), `defaultLanguageId` (`cardLanguageId`), `tradeBinderId` (the internal binder id) and `pricingProvider`. The answer reports `isSuccessful`, `totalImportedCount` and the per-line `errors` Moxfield could not resolve. A blank id throws before sending; without a session it throws `UnauthenticatedMoxfieldError`.

- **Endpoint**: `POST /v1/collections/import-deck`

- **Auth**: required
- **Response type**: [CollectionImportType](./src/schemas/output/collection-import/collection-import.types.ts)

```typescript
const result = await moxfield.collection.importDeck('deck-01-public', {
  condition: 'nearMint',
  tradeBinderId: 'binder-1',
});
```

| Option | Type | Description |
|---|---|---|
| `game` | `CollectionGameType` | Collection the imported copies live in |
| `notes` | `string` | Free-text notes attached to the copies |
| `condition` | `CollectionConditionType` | Condition assigned to imported copies |
| `cardLanguageId` | `string` | Language id, for example `LD58x` |
| `quantity` | `number` | Default copies per imported line, 1–99 |
| `tradeBinderId` | `string` | Internal trade binder id |
| `pricingProvider` | `string` | Provider code used to price cards |
| `format` | `CollectionImportFormat` | Import format (`moxfield`, `archidekt`, …), or `tappedOut` for profiles |

### `importFile(file: Blob, options?: CollectionImportOptions): Promise<CollectionImportType>`

Imports a collection file (`POST /v1/collections/import-file`) as multipart form data: the blob goes in the `file` field and keeps its filename when it is a `File`, otherwise `collection.txt` is used. The shared import options travel in the query mapped to `defaultCondition`, `defaultCardLanguageId`, `defaultQuantity`, `game`, `notes`, `tradeBinderId`, `pricingProvider` and `format`; `format` selects the parser (`moxfield`, `archidekt`, `cardsphere`, `deckBox`, `deckedBuilder`, `deckStats`, `helvault`, `manaBox` or `tappedOut`) and Moxfield defaults to `moxfield` CSV. The answer has the same `isSuccessful`/`totalImportedCount`/`errors` shape as `importDeck()`. Without a session it throws `UnauthenticatedMoxfieldError`; the strict entrypoint rejects a non-blob `file`.

- **Endpoint**: `POST /v1/collections/import-file`

- **Auth**: required
- **Response type**: [CollectionImportType](./src/schemas/output/collection-import/collection-import.types.ts)

```typescript
const file = new File(['"Count","Name",...\n'], 'collection.csv', { type: 'text/csv' });
const result = await moxfield.collection.importFile(file, {
  condition: 'nearMint',
  format: 'moxfield',
});
```

| Option | Type | Description |
|---|---|---|
| `game` | `CollectionGameType` | Collection the imported copies live in |
| `notes` | `string` | Free-text notes attached to the copies |
| `condition` | `CollectionConditionType` | Condition assigned to imported copies |
| `cardLanguageId` | `string` | Language id, for example `LD58x` |
| `quantity` | `number` | Default copies per imported line, 1–99 |
| `tradeBinderId` | `string` | Internal trade binder id |
| `pricingProvider` | `string` | Provider code used to price cards |
| `format` | `CollectionImportFormat` | Import format (`moxfield`, `archidekt`, …), or `tappedOut` for profiles |

### `importProfile(userName: string, options?: CollectionImportOptions): Promise<CollectionImportType>`

Imports a public profile into the signed-in collection (`POST /v1/collections/import-profile`). The options and `userName` travel in a JSON body with the same mapped fields as `importFile()`; Moxfield only supports TappedOut profiles here, so `format` defaults to `tappedOut`.

- **Endpoint**: `POST /v1/collections/import-profile`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: [CollectionImportType](./src/schemas/output/collection-import/collection-import.types.ts)

```typescript
const result = await moxfield.collection.importProfile('MoxfieldTester', { format: 'tappedOut', game: 'paper' });
console.log(result.totalImportedCount);
```

| Option | Type | Description |
|---|---|---|
| `game` | `CollectionGameType` | Collection the imported copies live in |
| `notes` | `string` | Free-text notes attached to the copies |
| `condition` | `CollectionConditionType` | Condition assigned to imported copies |
| `cardLanguageId` | `string` | Language id, for example `LD58x` |
| `quantity` | `number` | Default copies per imported line, 1–99 |
| `tradeBinderId` | `string` | Internal trade binder id |
| `pricingProvider` | `string` | Provider code used to price cards |
| `format` | `CollectionImportFormat` | Import format (`moxfield`, `archidekt`, …), or `tappedOut` for profiles |

### `remove(id: string): Promise<void>`

Removes one collection item (`DELETE /v1/collections/{id}`). `id` is the collection card id from `collection.search()`, not the card or printing id; a blank id is rejected before sending and the value is encoded once. Moxfield answers without a body.

- **Endpoint**: `DELETE /v1/collections/{id}`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: `void`

```typescript
await moxfield.collection.remove('item-1');
```

### `search(options?: CollectionSearchOptions): Promise<CollectionSearchType>`

Searches the signed-in account's collection (`GET /v1/collections/search`), one page at a time. `q` is Scryfall syntax and the rest of the options narrow the same query the collection page's filter panel builds.

The answer is the page plus the totals the collection page shows: `totalOverall`, `totalCommon`, `totalUncommon`, `totalRare`, `totalMythic` (also grouped under `totals`), `totalPrices` (a map of provider-and-currency keys to summed values), `areTotalsPartial` and `isEmpty`. Each item carries the card, its `quantity`, `condition`, `finish`, `isFoil`, `isPrefPrinting`, `rarity`, `game`, `isAlter`/`isProxy`, `language`, `notes`, `purchasePrice` and timestamps, and `id` is the collection card id the write methods take. `deck` and `tradeBinder` are passed through untyped: the collection page reads `id` and `name` from both. Query searches also carry `hasMore` and `searchSessionId`.

- **Endpoint**: `GET /v1/collections/search`
- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: [CollectionSearchType](./src/schemas/output/collection-search/collection-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

const page = await moxfield.collection.search({ condition: 'nearMint', pageSize: 50, q: 't:creature' });

for (const item of page.data) {
  console.log(item.quantity, item.card.name, item.finish);
}
```

| Option | Type | Description |
|---|---|---|
| `q` | `string` | Scryfall-style card query |
| `condition` | `'mint' \| 'nearMint' \| 'slightlyPlayed' \| 'moderatelyPlayed' \| 'heavilyPlayed' \| 'damaged'` | Only the copies in that condition |
| `finish` | `'nonFoil' \| 'foil' \| 'etched' \| 'glossy'` | Only the copies with that finish |
| `game` | `'paper' \| 'mtgo' \| 'arena'` | Only the copies in that game |
| `rarity` | `RarityType` | Only the cards of that rarity |
| `setId` | `string` | Only the cards of that set |
| `deckId` | `string` | Only the copies assigned to that deck |
| `tradeBinderId` | `string` | Only the copies inside that trade binder |
| `cardLanguageId` | `string` | Only the copies in that language (`LD58x` is English) |
| `notes` | `string` | Free-text match on the copy notes |
| `isAlter` / `isProxy` | `boolean` | Filter by the alter and playtest flags; `false` is a filter, `undefined` sends nothing |
| `priceMinimum` / `priceMaximum` | `number` | Price range of the copies |
| `pricingProvider` | `string` | Provider code the prices and totals are quoted for |
| `sortColumn` | `string` | Column to sort by; the collection page defaults to `cardName` |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |
| `searchSessionId` | `string` | Search session from a previous page, to keep paging the same search |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Items per page, 1–100 |

Query searches also report `hasMore` and `searchSessionId`, so a consumer can either follow `pageNumber`/`totalPages` or keep asking with the session id; plain collection browsing omits them.

### `searchPublic(publicId: string, options?: CollectionSearchOptions): Promise<PublicCollectionSearchType>`

Searches a public collection (`GET /v1/collections/search/{publicId}`) with the same options as `search()`. `publicId` is the account's `collectionPublicId`, not its user name; a blank id is rejected before sending and the value is encoded once.

The public answer carries the same items, totals and the owner the public collection page shows (`user`). It needs no session.

- **Endpoint**: `GET /v1/collections/search/{publicId}`
- **Response type**: [Public[CollectionSearchType](./src/schemas/output/collection-search/collection-search.types.ts)](./src/schemas/output/public-collection-search/public-collection-search.types.ts)

```typescript
const page = await moxfield.collection.searchPublic('oEWXWHM5eEGMmopExLWRCA', { pageSize: 25 });

console.log(page.user.userName, page.data.length, page.totalOverall);
```

| Option | Type | Description |
|---|---|---|
| `q` | `string` | Scryfall-style card query |
| `condition` | `'mint' \| 'nearMint' \| 'slightlyPlayed' \| 'moderatelyPlayed' \| 'heavilyPlayed' \| 'damaged'` | Only the copies in that condition |
| `finish` | `'nonFoil' \| 'foil' \| 'etched' \| 'glossy'` | Only the copies with that finish |
| `game` | `'paper' \| 'mtgo' \| 'arena'` | Only the copies in that game |
| `rarity` | `RarityType` | Only the cards of that rarity |
| `setId` | `string` | Only the cards of that set |
| `deckId` | `string` | Only the copies assigned to that deck |
| `tradeBinderId` | `string` | Only the copies inside that trade binder |
| `cardLanguageId` | `string` | Only the copies in that language (`LD58x` is English) |
| `notes` | `string` | Free-text match on the copy notes |
| `isAlter` / `isProxy` | `boolean` | Filter by the alter and playtest flags; `false` is a filter, `undefined` sends nothing |
| `priceMinimum` / `priceMaximum` | `number` | Price range of the copies |
| `pricingProvider` | `string` | Provider code the prices and totals are quoted for |
| `sortColumn` | `string` | Column to sort by; the collection page defaults to `cardName` |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |
| `searchSessionId` | `string` | Search session from a previous page, to keep paging the same search |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Items per page, 1–100 |

### `update(id: string, options: CollectionUpdateOptions): Promise<CollectionItemType>`

Edits one collection item (`PUT /v1/collections/{id}`). Moxfield requires `cardId` (the printing id), `cardLanguageId` and `quantity` (1–99). The optional fields are `condition`, `finish`, `game`, `deckId`, `tradeBinderId`, `isAlter`, `isProxy`, `purchasePrice` and `notes`; omitting one keeps the current value, and passing `null` for `deckId`, `tradeBinderId`, `notes` or `purchasePrice` clears it.

The answer is the updated collection item. A blank id, missing required field or out-of-range quantity throws before any request; without a session it throws `UnauthenticatedMoxfieldError`.

- **Endpoint**: `PUT /v1/collections/{id}`
- **Auth**: required
- **Response type**: [CollectionItemType](./src/schemas/output/collection-item/collection-item.types.ts)

```typescript
const updated = await moxfield.collection.update(item.id, {
  cardId: '6gveR',
  cardLanguageId: 'LD58x',
  condition: 'slightlyPlayed',
  quantity: 1,
});
```

| Option | Type | Description |
|---|---|---|
| `cardId` | `string` | Printing id of the card |
| `cardLanguageId` | `string` | Language id, for example `LD58x` |
| `quantity` | `number` | Copies left, 1–99 |
| `condition` | `CollectionConditionType` | New condition |
| `finish` | `FinishType` | New finish |
| `game` | `CollectionGameType` | Collection the copies live in |
| `deckId` | `string \| null` | Internal deck id; `null` clears the link |
| `tradeBinderId` | `string \| null` | Internal binder id; `null` clears the link |
| `isAlter` | `boolean` | Whether the copies are alters |
| `isProxy` | `boolean` | Whether the copies are playtest proxies |
| `purchasePrice` | `number \| null` | Price per copy; `null` clears it |
| `notes` | `string \| null` | Notes; `null` clears them |

## My Wishlist

Methods on `moxfield.wishlist`.

### `clearPreferredPrintings(): Promise<void>`

Clears every preferred printing of the account (`DELETE /preferred-printings`). This is a destructive call with no item filter; Moxfield answers without a body.

- **Endpoint**: `DELETE /preferred-printings`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: `void`

```typescript
await moxfield.wishlist.clearPreferredPrintings();
```

### `get(): Promise<AccountWishListType>`

Reads the account's wish list (`GET /v3/wishlist`): the deck Moxfield keeps for every user plus the signed-in viewer's state for it, the same pair `account.startup()` returns as `wishList`. `deck.format` is `wishList`, so the deck helpers that reject that format do not apply to it.

- **Endpoint**: `GET /v3/wishlist`
- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: [AccountWishListType](./src/schemas/output/account-wish-list/account-wish-list.types.ts)

```typescript
const { deck, viewerInfo } = await moxfield.wishlist.get();

console.log(deck.name, viewerInfo.isOwner);
```

### `importFromCollection(options?: PreferredPrintingsImportOptions): Promise<void>`

Derives the account's preferred printings from the cards already in its collection (`POST /preferred-printings/import-from-collection`). When `options.clearExisting` is `true`, the current preferred printings are replaced; the flag is sent as the `clearExisting` query parameter. Moxfield answers without a body.

- **Endpoint**: `POST /preferred-printings/import-from-collection`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: `void`

```typescript
await moxfield.wishlist.importFromCollection({ clearExisting: true });
```

| Option | Type | Description |
|---|---|---|
| `clearExisting` | `boolean` | Replace the current preferred printings when `true` |

### `preferredPrinting(uniqueCardId: string): Promise<PreferredPrintingType>`

Reads the preferred printing of one card (`GET /preferred-printings/{uniqueCardId}`). `uniqueCardId` is the card id, not a printing id; a blank id is rejected before sending and the value is encoded once. The answer is the preferred printing entry: `uniqueCardId`, `cardId` (printing id), `finish`, `createdAtUtc`, `lastUpdatedAtUtc` and the full `card`.

- **Endpoint**: `GET /preferred-printings/{uniqueCardId}`
- **Response type**: [PreferredPrintingType](./src/schemas/output/preferred-printing/preferred-printing.types.ts)

```typescript
const preferred = await moxfield.wishlist.preferredPrinting('LK7Nd');
console.log(preferred.card.name);
```

### `removePreferredPrinting(uniqueCardId: string): Promise<void>`

Removes the preferred printing of one card (`DELETE /preferred-printings/{uniqueCardId}`). `uniqueCardId` is the card id; a blank id is rejected before sending and Moxfield answers without a body.

- **Endpoint**: `DELETE /preferred-printings/{uniqueCardId}`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: `void`

```typescript
await moxfield.wishlist.removePreferredPrinting('LK7Nd');
```

### `setPreferredPrinting(uniqueCardId: string, options: PreferredPrintingSetOptions): Promise<void>`

Sets the preferred printing of one card (`PUT /preferred-printings/{uniqueCardId}`). `uniqueCardId` is the card id, `options.cardId` is the printing id and `options.finish` is `'nonFoil' \| 'foil' \| 'etched' \| 'glossy'`. Moxfield answers without a body; read `preferredPrinting()` again to verify the change.

- **Endpoint**: `PUT /preferred-printings/{uniqueCardId}`

- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.wishlist.setPreferredPrinting('LK7Nd', { cardId: '6gveR', finish: 'foil' });
```

| Option | Type | Description |
|---|---|---|
| `cardId` | `string` | Printing id of the preferred printing |
| `finish` | `FinishType` | Finish the account prefers |

### `preferredPrintings(options?: PreferredPrintingsOptions): Promise<PreferredPrintingPageType>`

Lists the account's preferred printings (`GET /preferred-printings`), one page at a time. Each entry has the same `uniqueCardId`, `cardId`, `finish`, `createdAtUtc`, `lastUpdatedAtUtc` and `card` shape as `preferredPrinting()`.

- **Endpoint**: `GET /preferred-printings`
- **Response type**: [PreferredPrintingPageType](./src/schemas/output/preferred-printing-page/preferred-printing-page.types.ts)

```typescript
const page = await moxfield.wishlist.preferredPrintings({ filter: 'Searing', pageSize: 50 });

for (const entry of page.data) {
  console.log(entry.card.name, entry.finish);
}
```

| Option | Type | Description |
|---|---|---|
| `filter` | `string` | Case-insensitive substring match on the card name |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Entries per page, 1–100 |

## My Trade Binders

Methods on `moxfield.tradeBinders`.

### `create(options: TradeBinderCreateOptions): Promise<TradeBinderType>`

Creates a trade binder (`POST /v1/trade-binders`). `name` is required and trimmed; `visibility` is `'public' | 'unlisted' | 'private' | 'deleted'`; `description` is optional and may be `null` for an empty description. The answer is the new binder with its internal `id` and public `publicId`.

- **Endpoint**: `POST /v1/trade-binders`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: [TradeBinderType](./src/schemas/output/trade-binder/trade-binder.types.ts)

```typescript
const binder = await moxfield.tradeBinders.create({
  description: 'Commander staples',
  name: 'Trade binder',
  visibility: 'public',
});
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | Binder name; trimmed and required |
| `visibility` | `VisibilityType` | Who can see the binder |
| `description` | `string \| null` | Optional description; `null` keeps it empty |

### `update(id: string, options: TradeBinderUpdateOptions): Promise<TradeBinderType>`

Edits one trade binder (`PUT /v1/trade-binders/{id}`). `id` is the internal binder id from `list()`, not its `publicId`. At least one of `name`, `description` or `visibility` is required; `description: null` clears it and omitting a field keeps the current value. The answer is the updated binder.

- **Endpoint**: `PUT /v1/trade-binders/{id}`

- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: [TradeBinderType](./src/schemas/output/trade-binder/trade-binder.types.ts)

```typescript
const binder = await moxfield.tradeBinders.update('binder-1', { name: 'Staples', visibility: 'public' });
console.log(binder.publicId);
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | New binder name |
| `description` | `string \| null` | New description; `null` clears it |
| `visibility` | `VisibilityType` | New visibility |

### `delete(id: string, options?: TradeBinderDeleteOptions): Promise<void>`

Deletes one trade binder (`DELETE /v1/trade-binders/{id}`). Pass `deleteCards: true` to delete the cards stored in the binder too; otherwise they stay in the collection. A blank id throws before sending and Moxfield answers without a body.

- **Endpoint**: `DELETE /v1/trade-binders/{id}`

- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.tradeBinders.delete('binder-1', { deleteCards: true });
```

| Option | Type | Description |
|---|---|---|
| `deleteCards` | `boolean` | Also delete cards stored in the binder |

### `list(): Promise<TradeBinderType[]>`

Lists every trade binder of the signed-in account (`GET /v1/trade-binders`). The answer is the whole list, not a page. Each binder carries its `publicId` — the one `get()` and the binder page take — and its `id`, the one the write methods take, plus `name`, `description` and `visibility` (`public`, `unlisted`, `private`, `deleted`). `createdBy` is passed through untyped.

- **Endpoint**: `GET /v1/trade-binders`
- **Auth**: required; without a session it throws `UnauthenticatedMoxfieldError` before sending
- **Response type**: [TradeBinderType](./src/schemas/output/trade-binder/trade-binder.types.ts)[]

```typescript
const binders = await moxfield.tradeBinders.list();

const binder = binders.find(candidate => candidate.name === 'Trade binder');
```

### `get(publicId: string, options?: CollectionSearchOptions): Promise<TradeBinderSearchType>`

Searches one trade binder (`GET /v1/trade-binders/{publicId}/search`), one page at a time, with the same filters as `collection.search()`. `publicId` is the binder's public id, not its internal one; a blank id is rejected before sending and the value is encoded once.

The answer carries the binder itself in `tradeBinder` and its cards in `data`, as collection items: the same shape `collection.search()` returns, so a binder entry and a collection entry are interchangeable.

- **Endpoint**: `GET /v1/trade-binders/{publicId}/search`
- **Response type**: [TradeBinderSearchType](./src/schemas/output/trade-binder-search/trade-binder-search.types.ts)

```typescript
const page = await moxfield.tradeBinders.get('oEWXWHM5eEGMmopExLWRCA', { pageSize: 50 });

for (const item of page.data) {
  console.log(item.quantity, item.card.name);
}
```

| Option | Type | Description |
|---|---|---|
| `q` | `string` | Scryfall-style card query |
| `condition` | `'mint' \| 'nearMint' \| 'slightlyPlayed' \| 'moderatelyPlayed' \| 'heavilyPlayed' \| 'damaged'` | Only the copies in that condition |
| `finish` | `'nonFoil' \| 'foil' \| 'etched' \| 'glossy'` | Only the copies with that finish |
| `game` | `'paper' \| 'mtgo' \| 'arena'` | Only the copies in that game |
| `rarity` | `RarityType` | Only the cards of that rarity |
| `setId` | `string` | Only the cards of that set |
| `deckId` | `string` | Only the copies assigned to that deck |
| `tradeBinderId` | `string` | Only the copies inside that trade binder |
| `cardLanguageId` | `string` | Only the copies in that language (`LD58x` is English) |
| `notes` | `string` | Free-text match on the copy notes |
| `isAlter` / `isProxy` | `boolean` | Filter by the alter and playtest flags; `false` is a filter, `undefined` sends nothing |
| `priceMinimum` / `priceMaximum` | `number` | Price range of the copies |
| `pricingProvider` | `string` | Provider code the prices and totals are quoted for |
| `sortColumn` | `string` | Column to sort by; the collection page defaults to `cardName` |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |
| `searchSessionId` | `string` | Search session from a previous page, to keep paging the same search |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Items per page, 1–100 |

## Curated Lists

Methods on `moxfield.curatedDecks`. Curated lists (formerly bookmarks) are shareable lists of decks created and managed by normal users. Episodes (`/v1/episodes*`) are a creator/editorial surface and are not exposed. Every curated-list method needs `auth` and throws `UnauthenticatedMoxfieldError` without a session.

### `list(options?: CuratedDeckListOptions): Promise<CuratedDeckListPageType>`

Lists the signed-in account's curated lists (`GET /v1/curated-decks`) with pagination and optional `sortType`/`sortDirection`. Each `CuratedDeckSummaryType` carries `id`, `name`, `description`, `likeCount`, `deckCount`, `visibility`, `createdByUser`, `createdAtUtc` and `lastUpdatedAtUtc`.

- **Endpoint**: `GET /v1/curated-decks`
- **Response type**: [CuratedDeckListPageType](./src/schemas/output/curated-deck-list-page/curated-deck-list-page.types.ts)

```typescript
const page = await moxfield.curatedDecks.list({ pageNumber: 1, pageSize: 25 });
for (const list of page.data) {
  console.log(list.id, list.name, list.deckCount);
}
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Page size, 1–100 |
| `sortType` | `string` | Sort field for `byUser()`, for example `name` |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |

### `byUser(username: string, options?: CuratedDeckListOptions): Promise<CuratedDeckListPageType>`

Lists one page of curated lists by a user (`GET /v1/curated-decks/by-user/{userName}/all`). Supports `pageNumber`, `pageSize`, `sortType` (`name`, …) and `sortDirection` (`ascending`/`descending`).

- **Endpoint**: `GET /v1/curated-decks/by-user/{userName}/all`
- **Response type**: [CuratedDeckListPageType](./src/schemas/output/curated-deck-list-page/curated-deck-list-page.types.ts)

```typescript
const page = await moxfield.curatedDecks.byUser('Moxfield', { sortDirection: 'ascending', sortType: 'name' });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Page size, 1–100 |
| `sortType` | `string` | Sort field for `byUser()`, for example `name` |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |

### `get(id: string): Promise<CuratedDeckDetailType>`

Reads one curated list (`GET /v1/curated-decks/{id}`). The `CuratedDeckDetailType` adds `hashtags` and the first page of `decks` (`CuratedDeckEntryType`: `createdAtUtc`, optional `folder`, and the `DeckSearchItemType` under `deck`).

- **Endpoint**: `GET /v1/curated-decks/{id}`
- **Response type**: [CuratedDeckDetailType](./src/schemas/output/curated-deck-detail/curated-deck-detail.types.ts)

```typescript
const list = await moxfield.curatedDecks.get('JoXWA');
console.log(list.name, list.decks.totalResults);
```

### `decks(id: string, options?: PaginationOptions): Promise<CuratedDeckDecksPageType>`

Lists one page of the decks in a curated list (`GET /v1/curated-decks/{id}/decks`).

- **Endpoint**: `GET /v1/curated-decks/{id}/decks`
- **Response type**: [CuratedDeckDecksPageType](./src/schemas/output/curated-deck-decks-page/curated-deck-decks-page.types.ts)

```typescript
const decks = await moxfield.curatedDecks.decks('JoXWA', { pageNumber: 1, pageSize: 25 });
console.log(decks.data.length);
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Page size, 1–100 |

### `viewer(id: string): Promise<CuratedDeckViewerType>`

Reads the signed-in viewer state for a list (`GET /v1/curated-decks/{id}/viewer`): `notes`, `isLiked` and `isPinned`.

- **Endpoint**: `GET /v1/curated-decks/{id}/viewer`
- **Response type**: [Curated[DeckViewerType](./src/schemas/output/deck-viewer/deck-viewer.types.ts)](./src/schemas/output/curated-deck-viewer/curated-deck-viewer.types.ts)

```typescript
const viewer = await moxfield.curatedDecks.viewer('JoXWA');
console.log(viewer.isLiked, viewer.isPinned);
```

### `addDeck(id: string, options: CuratedDeckAddDeckOptions): Promise<void>`

Adds one deck to a curated list (`POST /v1/curated-decks/{id}/decks`). `deckId` is the internal deck id (`decks[].id`); `folder` is an optional label inside the list. Answers without a body.

- **Endpoint**: `POST /v1/curated-decks/{id}/decks`
- **Response type**: `void`

```typescript
await moxfield.curatedDecks.addDeck('JoXWA', { deckId: 'owMN9j', folder: 'Ramp' });
```

| Option | Type | Description |
|---|---|---|
| `deckId` | `string` | Internal deck id (`decks[].id`) to add |
| `folder` | `string` | Optional folder label inside the list |

### `removeDeck(id: string, deckId: string): Promise<void>`

Removes one deck from a curated list (`DELETE /v1/curated-decks/{id}/decks/{deckId}`). Answers without a body.

- **Endpoint**: `DELETE /v1/curated-decks/{id}/decks/{deckId}`
- **Response type**: `void`

```typescript
await moxfield.curatedDecks.removeDeck('JoXWA', 'owMN9j');
```

### `like(id: string): Promise<void>`

Likes one curated list (`POST /v1/curated-decks/{id}/like`). Needs `auth` and answers without a body; liking your own list is rejected by Moxfield with `400`.

- **Endpoint**: `POST /v1/curated-decks/{id}/like`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.curatedDecks.like('JoXWA');
```

### `unlike(id: string): Promise<void>`

Removes the like from one curated list (`POST /v1/curated-decks/{id}/unlike`). Needs `auth` and answers without a body.

- **Endpoint**: `POST /v1/curated-decks/{id}/unlike`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.curatedDecks.unlike('JoXWA');
```

### `create(options: CuratedDeckCreateOptions): Promise<CuratedDeckCreatedType>`

Creates a curated list (`POST /v1/curated-decks`). `name` is required and trimmed; `description`, `notes`, `visibility` and an initial `deckId` are optional and only sent when defined. Returns `{ id }` of the new list.

- **Endpoint**: `POST /v1/curated-decks`
- **Response type**: [CuratedDeckCreatedType](./src/schemas/output/curated-deck-created/curated-deck-created.types.ts)

```typescript
const created = await moxfield.curatedDecks.create({
  description: 'Ramp decks',
  name: 'Ramp lists',
  visibility: 'public',
});
console.log(created.id);
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | List name; trimmed and required |
| `description` | `string` | Optional description |
| `notes` | `string` | Optional private notes |
| `visibility` | `VisibilityType` | List visibility |
| `deckId` | `string` | Optional deck id to seed the list with |

### `update(id: string, options: CuratedDeckUpdateOptions): Promise<void>`

Edits one curated list (`PUT /v1/curated-decks/{id}`). `name` is required; `description`, `notes` and `visibility` are optional and only defined fields are sent. The response has no body.

- **Endpoint**: `PUT /v1/curated-decks/{id}`
- **Response type**: `void`

```typescript
await moxfield.curatedDecks.update('JoXWA', { description: 'Updated', name: 'List test' });
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | List name; trimmed and required |
| `description` | `string` | Optional description |
| `notes` | `string` | Optional private notes |
| `visibility` | `VisibilityType` | List visibility |

### `delete(id: string): Promise<void>`

Deletes one curated list (`DELETE /v1/curated-decks/{id}`). Answers without a body.

- **Endpoint**: `DELETE /v1/curated-decks/{id}`
- **Response type**: `void`

```typescript
await moxfield.curatedDecks.delete('JoXWA');
```

## Anonymous startup

Methods on `moxfield.startup`. The anonymous bootstrap is public and needs no session.

### `anonymous(): Promise<AnonymousStartupType>`

Reads the public Moxfield bootstrap (`GET /v1/startup/anonymous`). It returns `allLists` (`gameChangers`, `extraTurns`, `massLandDenial` and `tutors`, each a map from `uniqueCardId` to `true`) and `commanderBrackets` (`rulesVersion` and `gameChangerCategories`).

- **Endpoint**: `GET /v1/startup/anonymous`
- **Response type**: [AnonymousStartupType](./src/schemas/output/anonymous-startup/anonymous-startup.types.ts)

```typescript
const startup = await moxfield.startup.anonymous();

console.log(Object.keys(startup.allLists.gameChangers).length, startup.commanderBrackets.rulesVersion);
```

## My Account

Methods on `moxfield.account`.

### `startup(): Promise<AccountContextType>`

Bootstraps the whole context of the signed-in account in one request: the session credentials, the profile, the users it follows, the muted users, the wish list with its viewer state, the Commander card lists and the Commander bracket categories. It authenticates with the refresh cookie, like a renewal does, so the session needs `refreshToken`; without one the call throws `UnauthenticatedMoxfieldError` before making any request.

- **Endpoint**: `POST /v1/startup/authenticated`
- **Response type**: [AccountContextType](./src/schemas/output/account-context/account-context.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: {
    onRefresh: refreshToken => saveRefreshToken(refreshToken),
    refreshToken: 'b42ef10a-…',
    userId: 'APbWA',
  },
});

const context = await moxfield.account.startup();

const gameChangers = Object.keys(context.allLists.gameChangers);

const summary = `${context.refresh.user_name}: ${gameChangers.length} game changers, bracket rules v${context.commanderBrackets.rulesVersion}, wish list ${context.wishList.deck.publicId}`;
```

The answer carries a fresh bearer token and a rotated refresh cookie, and the session adopts both: every later request uses the new token and `onRefresh` receives the value to persist. `refresh.preferences` and `refresh.view_settings` are the deck builder's per-user settings: the library types the flags it documents as optional, because Moxfield adds and removes them.

The context has one schema per section, and each one is exported as a type of its own: `AccountRefreshType` (credentials, profile and settings), `AccountFollowsType`, `AccountWishListType` (the wish-list deck and its `viewerInfo`), `AccountWishListDeckType`, `AccountListsType` (the Commander card lists), `CommanderBracketsType` (`rulesVersion` and the per-card game-changer categories) and `AccountMutedUserType` (`id`, `mutedAtUtc` and the muted user summary). Inside `refresh`, `preferences` is typed as `AccountPreferencesType`, `view_settings` as `AccountViewSettingsType`, `collectionVisibility` as `VisibilityType` and `mature_content_pref` as a string.

### `notificationPreferences(): Promise<NotificationPreferenceType>`

Reads the notification delivery preferences of the signed-in account: one entry per notification type and subscription channel with its email, browser-push and device-push booleans. It needs `auth` and throws `UnauthenticatedMoxfieldError` without a session. The private `GET /v1/users/details/{userName}` endpoint is moderator/support-only (it answers `401` to a normal session), so `account.details()` is intentionally not exposed; the account's own profile and preferences come from `account.startup()`.

- **Endpoint**: `GET /v1/notifications/preferences`
- **Response type**: [[Notification](./src/schemas/output/notification/notification.types.ts)PreferenceType](./src/schemas/output/notification-preferences/notification-preferences.types.ts)

```typescript
const preferences = await moxfield.account.notificationPreferences();

const emailTypes = preferences
  .filter(preference => preference.subscriptionType === 'email' && preference.sendEmail)
  .map(preference => preference.notificationType);
```

### `setProfileImage(file: Blob): Promise<void>`

Uploads the profile avatar (`POST /v1/users/profile/image`) as multipart form data with a `file` field. Needs `auth` and resolves with nothing.

- **Endpoint**: `POST /v1/users/profile/image`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.setProfileImage(new Blob(['avatar'], { type: 'image/png' }));
```

### `deleteProfileImage(): Promise<void>`

Deletes the profile avatar (`DELETE /v1/users/profile/image`). Needs `auth` and resolves with nothing.

- **Endpoint**: `DELETE /v1/users/profile/image`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.deleteProfileImage();
```

### `setBanner(file: Blob): Promise<void>`

Uploads the profile banner (`POST /v1/users/profile/background-image`) as multipart form data with a `file` field. Needs `auth` and resolves with nothing.

- **Endpoint**: `POST /v1/users/profile/background-image`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.setBanner(new Blob(['banner'], { type: 'image/png' }));
```

### `deleteBanner(): Promise<void>`

Deletes the profile banner (`DELETE /v1/users/profile/background-image`). Needs `auth` and resolves with nothing.

- **Endpoint**: `DELETE /v1/users/profile/background-image`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.deleteBanner();
```

### `setDateOfBirth(dateOfBirth: string): Promise<void>`

Sets the date of birth (`POST /v1/users/date-of-birth`) with a JSON body `{ dateOfBirth }`. Needs `auth` and resolves with nothing.

- **Endpoint**: `POST /v1/users/date-of-birth`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.setDateOfBirth('1990-01-01');
```

### `setCollectionVisibility(collectionVisibility: VisibilityType): Promise<void>`

Sets the collection visibility (`PUT /v1/users/collection-visibility`) with a JSON body `{ visibility }`. Needs `auth` and resolves with nothing.

- **Endpoint**: `PUT /v1/users/collection-visibility`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.setCollectionVisibility('public');
```

### `setContentPreferences(matureContentPref: string): Promise<void>`

Saves the mature-content preference (`PUT /v1/users/content-preferences`). Needs `auth` and resolves with nothing.

- **Endpoint**: `PUT /v1/users/content-preferences`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.setContentPreferences('noMatureContent');
```

### `setViewSettings(settings: AccountViewSettingsType): Promise<void>`

Saves the account deck view settings (`PUT /v1/users/view-settings`) with the `AccountViewSettingsType` object as the JSON body. Needs `auth` and resolves with nothing.

- **Endpoint**: `PUT /v1/users/view-settings`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.setViewSettings({
  collectionStyle: 'arena',
  foilMode: 'animated',
  groupBy: 'type',
  ignoreAuthorOverrides: false,
  sortBy: 'name',
  useMana: true,
  usePrice: false,
  useSet: false,
  viewMode: 'table',
});
```

### `setUserPreferences(preferences: Record<string, boolean | number | string>): Promise<void>`

Saves one or more per-user preferences (`PUT /v1/user-preferences`) with the preferences object as the JSON body. Needs `auth` and resolves with nothing.

- **Endpoint**: `PUT /v1/user-preferences`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.account.setUserPreferences({ defaultPageSize: 50, useOldDeckEditor: false });
```

### `updateProfile(options: ProfileUpdateOptions): Promise<void>`

Updates the public profile (`displayName`, `location`, `preferredPronouns`, `profile`) with a JSON body. Needs `auth` and resolves with nothing.

- **Endpoint**: `PUT /v1/users/profile`
- **Response type**: `void`

```typescript
await moxfield.account.updateProfile({ displayName: 'MoxfieldTester', location: 'Spain' });
```

| Option | Type | Description |
|---|---|---|
| `displayName` | `string` | Public display name |
| `location` | `string` | Public location |
| `preferredPronouns` | `string` | Preferred pronouns |
| `profile` | `string` | Public profile text |

### `logout(): Promise<void>`

Closes the current session. The refresh cookie it invalidates stops working, so the caller has to sign in again to get a new one. It needs `auth`; without a session it throws `UnauthenticatedMoxfieldError` instead of sending an anonymous request.

- **Endpoint**: `POST /v2/account/logout`
- **Response type**: `void`

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

await moxfield.account.logout();
```

### `logoutEverywhere(): Promise<void>`

Revokes every session of the account, including the ones opened on other devices, so every stored refresh cookie stops working. It needs `auth` and throws `UnauthenticatedMoxfieldError` without a session.

- **Endpoint**: `POST /v1/account/logout-everywhere`
- **Response type**: `void`

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi({
  auth: { refreshToken: 'b42ef10a-…', userId: 'APbWA' },
});

await moxfield.account.logoutEverywhere();
```

Both logout calls resolve with nothing: Moxfield answers `204 No Content`, so there is no body to read.

## Notifications

Methods on `moxfield.notifications` (served by `api2.moxfield.com`).

### `list(options?: NotificationFeedOptions): Promise<NotificationPage>`

Reads one page of the signed-in account notifications with optional `limit`, `action` and `timestamp` cursors. Each entry carries its `type`, `notificationType`, `createdAtUtc`, `isRead` and optional `deck`/`items`/`itemCount`. Needs `auth`.

- **Endpoint**: `GET /notifications?limit=&action=&timestamp=`
- **Response type**: [[Notification](./src/schemas/output/notification/notification.types.ts)Page](./src/schemas/output/notification-page/notification-page.types.ts)

```typescript
const page = await moxfield.notifications.list({ limit: 25 });
console.log(page.unreadCount, page.data.length);
```

| Option | Type | Description |
|---|---|---|
| `limit` | `number` | Page size, 1–100 |
| `action` | `string` | Optional cursor action |
| `timestamp` | `string` | Optional cursor timestamp |

### `markAllRead(): Promise<void>`

Marks every notification of the signed-in account as read (`POST /notifications/mark-as-read/all`). Needs `auth` and resolves with nothing.

- **Endpoint**: `POST /notifications/mark-as-read/all`
- **Response type**: `void`

```typescript
await moxfield.notifications.markAllRead();
```

### `setPreferences(preferences: NotificationPreferenceType): Promise<void>`

Replaces the account notification delivery preferences (`PUT /v1/notifications/preferences`). On `moxfield-api/strict` each entry is validated against the shared preference schema before sending. Needs `auth` and resolves with nothing.

- **Endpoint**: `PUT /v1/notifications/preferences`
- **Response type**: `void`

```typescript
await moxfield.notifications.setPreferences(preferences);
```

### `unreadCount(): Promise<UnreadNotificationCountType>`

Reads the unread notification badge count. Needs `auth`.

- **Endpoint**: `GET /notifications/unread-count`
- **Response type**: [Unread[Notification](./src/schemas/output/notification/notification.types.ts)CountType](./src/schemas/output/unread-notification-count/unread-notification-count.types.ts)

```typescript
const { data, unreadCount } = await moxfield.notifications.list();
const badge = await moxfield.notifications.unreadCount();
```

## Cards

Methods on `moxfield.cards`.

### `byId(id: string): Promise<CardType>`

Resolves one card from its Moxfield printing id or its Scryfall id and answers
the card itself, unwrapped from the `card` field Moxfield sends. A blank id is
rejected with a `TypeError`; an unknown id throws a `MoxfieldError` with status
`404`.

A `uniqueCardId` is not a valid id here either: the two share one namespace, so
pass the printing `id` when the printing matters and use `editions()` when you
have an oracle identity.

- **Endpoint**: `GET /v1/cards/{id}`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)

```typescript
const card = await moxfield.cards.byId('6gveR');
```

### `bySet(set: string, collectorNumber: string | number): Promise<CardType>`

Resolves one card from its set code and collector number and answers the card
itself. A blank set code or collector number is rejected with a `TypeError`; an
unknown pair throws a `MoxfieldError` with status `404`.

- **Endpoint**: `GET /v1/cards/{setCode}/{collectorNumber}`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)

```typescript
const card = await moxfield.cards.bySet('mh1', 254);
```

### `cheapestPrintings(uniqueCardIds: string[]): Promise<CheapestPrintingsType>`

Answers, per card and per provider, the printing Moxfield considers the cheapest.
The result is the map keyed by `uniqueCardId`, unwrapped from the
`cheapestPrintings` field, and each entry carries the `cardId`, the `finish` and
the `price` when Moxfield has one.

The ids travel as one comma-separated list, so a whole decklist is resolved in a
single request. An empty list, or one with a blank id, is rejected with a
`TypeError` before any request.

- **Endpoint**: `GET /v1/cards/cheapest-printings`
- **Response type**: [CheapestPrintingsType](./src/schemas/output/cheapest-printings/cheapest-printings.types.ts)

```typescript
const cheapest = await moxfield.cards.cheapestPrintings(['EZyKV', 'LK7Nd']);

const tcgplayer = cheapest.EZyKV?.tcgplayer;
console.log(tcgplayer?.cardId, tcgplayer?.price);
```

### `details(id: string): Promise<{ card: CardType; editions: CardEditionType[] }>`

Reads the card page payload: the card plus every printing Moxfield knows for its
`uniqueCardId`. `card` is the printing Moxfield treats as the default, so
`editions` is what tells the printings apart. A blank id is rejected with a
`TypeError` before any request; an unknown id throws a `MoxfieldError` with
status `404`.

`id` is the **printing** id. Printing ids and `uniqueCardId`s share one namespace,
so a `uniqueCardId` that also identifies a printing of another card resolves that
printing instead: `details('EZyKV')` answers Shambling Remains, because `EZyKV` is
also a printing id, while `editions('EZyKV')` answers the 149 printings of Sol
Ring. Read the `id` field of the card and pass that.

- **Endpoint**: `GET /v2/cards/details/{id}`
- **Response type**: { card: [CardType](./src/schemas/output/card/card.types.ts); editions: [CardEditionType](./src/schemas/output/card-edition/card-edition.types.ts)[] }

```typescript
const { card, editions } = await moxfield.cards.details('6gveR');
```

An edition carries `cardId`, `uniqueCardId`, `name`, `abbreviation`, `cn`,
`rarity`, `releasedAt`, the finish flags (`hasFoil`, `hasNonFoil`, `hasEtched`,
`hasGlossy`), `frame`, the optional `frame_effects`, `border_color`, `promo_types`,
`imageCardId` and `prices`.
Its `name` is the name of the **set** and its `abbreviation` is the set code, so
read `card.name` and `card.set` for the card itself.

### `editions(uniqueCardId: string): Promise<CardEditionType[]>`

Lists every printing of one card, identified by its `uniqueCardId`. It is the
printing list on its own; `details()` returns the same list next to the card, so
prefer that one when the card is needed as well. A blank id is rejected with a
`TypeError`.

- **Endpoint**: `GET /v3/cards/editions/{uniqueCardId}`
- **Response type**: [CardEditionType](./src/schemas/output/card-edition/card-edition.types.ts)[]

```typescript
const editions = await moxfield.cards.editions('EZyKV');
```

### `lookup(options: CardLookupOptions): Promise<CardType>`

Resolves one printing by name and, optionally, by set and collector number, and
answers the card itself rather than a page. `uniqueCardId` is the oracle identity
every printing shares; `id` is the printing.

Without `set` Moxfield answers the printing it treats as the default, which is
not necessarily the original one, so pass `set` and `collectorNumber` when the
printing matters. A blank name is rejected with a `TypeError` before any request;
an unknown name and set pair throws a `MoxfieldError` with status `404`.

- **Endpoint**: `GET /v2/cards/lookup`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const card = await moxfield.cards.lookup({ collectorNumber: 57, name: 'Sol Ring', set: 'ecc' });
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | Card name; trimmed and required |
| `set` | `string` | Set code that narrows the answer, for example `ecc` |
| `collectorNumber` | `string \| number` | Collector number inside the set; sent as `cn` |

### `named(fuzzy: string, options?: CardNamedOptions): Promise<CardType>`

Resolves a card from a partial name, the way the deck editor's card box does, and
answers the best match. It is the fuzzy endpoint: `cards.search()` runs a whole
Scryfall query, `lookup()` is the exact one and `cardsNamed.findByName()` is the
plural search over `GET /v3/cards/named`. A blank name is rejected with a
`TypeError`; when Moxfield answers `200` with a `null` body or a not-found
payload (an ambiguous or unmatched name), `named()` throws
`NotFoundMoxfieldError`.

- **Endpoint**: `GET /v2/cards/named`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)

```typescript
const card = await moxfield.cards.named('sol rin');
```

| Option | Type | Description |
|---|---|---|
| `set` | `string` | Set code to restrict the answer to one set |

### `prices(id: string): Promise<CardPricePointType[]>`

Reads the price history of one printing, one point per day. Each point carries
`date` and whatever providers Moxfield had a price for that day, so a missing
provider is an absent value, not a zero. The id is the printing id (`id`), not
the `uniqueCardId`; a blank id is rejected with a `TypeError`.

- **Endpoint**: `GET /v2/cards/{id}/prices`
- **Response type**: [CardPricePointType](./src/schemas/output/card-price-point/card-price-point.types.ts)[]

```typescript
const history = await moxfield.cards.prices('LK7Nd');

const last = history.at(-1);
console.log(last?.date, last?.usd, last?.ck);
```

| Field | Provider |
|---|---|
| `usd`, `eur`, `tix` | Scryfall-style market prices |
| `ck`, `ck_buy` | Card Kingdom |
| `csi` | Cool Stuff Inc |
| `ct` | CardTrader |
| `mp` | Manapool |
| `scg`, `scg_buy` | StarCityGames |

### `rulings(uniqueCardId: string): Promise<CardRulingType[]>`

Lists the official rulings of one card, identified by its `uniqueCardId`. Each
ruling carries its `source` (`wotc` today), the date it was `publishedAt` and the
`comment` text. A card without rulings answers an empty list, so an empty array
is not an error; a blank id is rejected with a `TypeError`.

- **Endpoint**: `GET /v3/cards/rulings/{uniqueCardId}`
- **Response type**: [CardRulingType](./src/schemas/output/card-ruling/card-ruling.types.ts)[]

```typescript
const rulings = await moxfield.cards.rulings('kpxN0');

for (const ruling of rulings) {
  console.log(ruling.publishedAt, ruling.comment);
}
```

### `scan(name: string, options?: CardScanOptions): Promise<CardScanType>`

Resolves a card from the name a card scanner read, the way the scan feature of
the deck editor does, and reports how Moxfield matched the scanner locator. The
web scanner recognises the card locally and sends only the name and, when its
index knows them, the set code and collector number; no image is uploaded.

`match` is one of:

| Value | Meaning |
|---|---|
| `exact` | The name resolved and, when `set` and `collectorNumber` were sent, both matched. A name-only lookup is also `exact`. |
| `set` | The set matched but the collector number was missing or did not match; Moxfield answers one printing from that set. |
| `fallback` | The set or collector number did not apply to that card; Moxfield answers its default printing. |

A `set` or `collectorNumber` that does not apply does not throw: the call answers
the card with `match: 'fallback'`. Only a name that does not resolve throws a
`MoxfieldError` with status `404`; a blank name, or a `collectorNumber` without a
`set`, is rejected with a `TypeError` before any request. Without `set` and
`collectorNumber` the printing is Moxfield's default and is not guaranteed to
stay the same.

- **Endpoint**: `GET /v1/card-scanning/lookup`
- **Response type**: [CardScanType](./src/schemas/output/card-scan/card-scan.types.ts)

```typescript
const { card, match } = await moxfield.cards.scan('Sol Ring', { collectorNumber: 57, set: 'ecc' });

if (match === 'fallback') {
  console.log('the scanner set did not match; using', card.set);
}
```

| Option | Type | Description |
|---|---|---|
| `set` | `string` | Set code the scanner read; matched case-insensitively |
| `collectorNumber` | `string \| number` | Collector number the scanner read; sent as `cn`, matched as text, and requires `set` |

### `search(query: string, options?: CardSearchOptions): Promise<CardSearchType>`

Runs a Scryfall-style query against the public card search and returns one page
of matching cards with the total Moxfield counted. It is the discovery entry:
`lookup()`, `named()`, `byId()`, `bySet()` and the rest of the card reads are the
companion single-card reads. An empty query is rejected with a `TypeError`
before any request is made; when Moxfield answers `200` with a not-found payload
because the query matches no cards, `search()` throws `NotFoundMoxfieldError`.

The endpoint pages with `page` (one-based) and answers a fixed page of cards, so
there is no page size to configure; `hasMore` tells whether another page exists.
`totalCards` is the size of the whole result set, not of the page.

- **Endpoint**: `GET /v2/cards/search`
- **Response type**: [CardSearchType](./src/schemas/output/card-search/card-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const page = await moxfield.cards.search('t:goblin cmc<=2', { pageNumber: 2 });

for (const card of page.data) {
  console.log(card.name, card.set, card.rarity);
}
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to read, starting at 1; sent as `page`. A page below 1 is rejected with a `TypeError` |

The page carries `data` (the cards), `hasMore` (whether another page exists) and
`totalCards` (matches for the whole query). Each card has the same shape the rest
of the library returns: `id` (the printing id), `uniqueCardId`, `name`, `set`,
`set_name`, `cn`, `rarity`, `mana_cost`, `type_line`, `oracle_text`, `legalities`,
`prices`, `card_faces` and the rest of `CardType`.

## Cards Named

Methods on `moxfield.cardsNamed`.

### `findByName(q: string, count?: number): Promise<{ cards: CardType[] }>`

Fuzzy card name search. Returns up to `count` matching cards (default: `10`).

- **Endpoint**: `GET /v3/cards/named`
- **Response type**: { cards: [CardType](./src/schemas/output/card/card.types.ts)[] }

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const results = await moxfield.cardsNamed.findByName('Ozai', 5);
```

| Parameter | Type | Description |
|---|---|---|
| `q` | `string` | Card name to search for |
| `count` | `number` | Maximum number of matches to return (default: `10`) |

### `findFirstByName(q: string): Promise<CardType | undefined>`

Returns the single best match for a card name, or `undefined` if none found. It is `findByName(q, 1)` taking the first card.

- **Endpoint**: `GET /v3/cards/named` (with `count=1`)
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts) | undefined

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const card = await moxfield.cardsNamed.findFirstByName('Ozai, the Phoenix King');
```

## Users

Methods on `moxfield.users`.

### `blocked(): Promise<UserBlockedEntryType[]>`

Lists the users blocked by the signed-in account (`GET /v1/users/blocked`) with the timestamp and user summary of each entry. Needs `auth`.

- **Endpoint**: `GET /v1/users/blocked`
- **Auth**: required
- **Response type**: [UserBlockedEntryType](./src/schemas/output/user-blocked-entry/user-blocked-entry.types.ts)[]

```typescript
const blocked = await moxfield.users.blocked();
console.log(blocked.map(entry => entry.user.userName));
```

### `muted(): Promise<UserMutedEntryType[]>`

Lists the users muted by the signed-in account (`GET /v1/users/muted`) with the timestamp and user summary of each entry. Needs `auth`.

- **Endpoint**: `GET /v1/users/muted`
- **Auth**: required
- **Response type**: [UserMutedEntryType](./src/schemas/output/user-muted-entry/user-muted-entry.types.ts)[]

```typescript
const muted = await moxfield.users.muted();
console.log(muted.map(entry => entry.user.userName));
```

### `block(username: string): Promise<void>`

Blocks one user (`POST /v1/users/{userName}/block`). Needs `auth`, rejects a blank user name before sending and resolves with nothing.

- **Endpoint**: `POST /v1/users/{userName}/block`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.users.block('friend');
```

### `unblock(id: string): Promise<void>`

Removes one block by entry id returned from `blocked()` (`DELETE /v1/users/blocked/{id}`). Needs `auth`, rejects a blank id before sending and resolves with nothing.

- **Endpoint**: `DELETE /v1/users/blocked/{id}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.users.unblock(blocked[0].id);
```

### `mute(username: string): Promise<void>`

Mutes one user (`POST /v1/users/{userName}/mute`). Needs `auth`, rejects a blank user name before sending and resolves with nothing.

- **Endpoint**: `POST /v1/users/{userName}/mute`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.users.mute('friend');
```

### `unmute(username: string): Promise<void>`

Unmutes one user (`DELETE /v1/users/muted/{userName}`). Needs `auth`, rejects a blank user name before sending and resolves with nothing.

- **Endpoint**: `DELETE /v1/users/muted/{userName}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.users.unmute('friend');
```

### `follow(username: string): Promise<UserSummaryType>`

Follows one Moxfield user (`POST /v1/users/follow/{userName}`) and returns the followed user summary. Needs `auth` and rejects a blank user name before sending.

- **Endpoint**: `POST /v1/users/follow/{userName}`
- **Auth**: required
- **Response type**: [UserSummaryType](./src/schemas/output/user-summary/user-summary.types.ts)

```typescript
const followed = await moxfield.users.follow('Au57inC');
console.log(followed.userName);
```

### `unfollow(username: string): Promise<void>`

Unfollows one Moxfield user (`POST /v1/users/unfollow/{userName}`). Needs `auth`, rejects a blank user name before sending and answers without a body.

- **Endpoint**: `POST /v1/users/unfollow/{userName}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.users.unfollow('Au57inC');
```

### `followers(userName: string, options?: PaginationOptions): Promise<UserRelationPageType>`

Reads one page of a user's public followers list (`GET /v1/users/{userName}/followers`). No session is needed; the user name is encoded in the path.

- **Endpoint**: `GET /v1/users/{userName}/followers`
- **Response type**: [UserRelationPageType](./src/schemas/output/user-relation-page/user-relation-page.types.ts)

```typescript
const followers = await moxfield.users.followers('MoxfieldTester', { pageNumber: 1, pageSize: 25 });
console.log(followers.data.length);
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |

### `following(userName: string, options?: PaginationOptions): Promise<UserRelationPageType>`

Reads one page of the users a user follows (`GET /v1/users/{userName}/following`). No session is needed; the user name is encoded in the path.

- **Endpoint**: `GET /v1/users/{userName}/following`
- **Response type**: [UserRelationPageType](./src/schemas/output/user-relation-page/user-relation-page.types.ts)

```typescript
const following = await moxfield.users.following('MoxfieldTester', { pageNumber: 1, pageSize: 25 });
console.log(following.data.length);
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |
### `dashboard(options?: UserDashboardOptions): Promise<UserDashboardType>`

Reads the dashboard feed with the requested page sizes (`followingPageSize`, `allPageSize`), returned as `followingDecks` pages.

- **Endpoint**: `GET /v2/dashboards/user`
- **Response type**: [UserDashboardType](./src/schemas/output/user-dashboard/user-dashboard.types.ts)

```typescript
const dashboard = await moxfield.users.dashboard({ allPageSize: 10, followingPageSize: 10 });
console.log(dashboard.followingDecks.totalResults);
```

| Option | Type | Description |
|---|---|---|
| `followingPageSize` | `number` | Page size of the following-decks feed, 1–100 |
| `allPageSize` | `number` | Page size of the all-decks feed, 1–100 |

### `follows(): Promise<UserFollowsMapType>`

Reads the follow maps of the signed-in account (`following` and `followers`, each user name to a boolean). Needs `auth` and throws `UnauthenticatedMoxfieldError` without a session.

- **Endpoint**: `GET /v1/users/follows`
- **Response type**: [UserFollowsMapType](./src/schemas/output/user-follows-map/user-follows-map.types.ts)

```typescript
const follows = await moxfield.users.follows();
console.log(Object.keys(follows.following).length);
```

### `findById(username: string): Promise<UserProfileType>`

Fetches a public user profile by its exact Moxfield user name. The profile includes follower/following/deck counts, the "user since" date, visibility settings, external sites and the full badge objects. An empty user name is rejected with a `TypeError` before any request; unknown users throw a `MoxfieldError` with status `404`.

- **Endpoint**: `GET /v1/users/{username}`
- **Response type**: [UserProfileType](./src/schemas/output/user-profile/user-profile.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const profile = await moxfield.users.findById('Au57inC');
```

### `search(filter: string, options?: UserSearchOptions): Promise<UserSearchType>`

Single-page wrapper around the user search endpoint, with the same pagination metadata as deck search (`pageNumber`, `pageSize`, `totalPages`, `totalResults`, `data`). `filter` is a free-text user name filter of at least 3 characters; Moxfield rejects shorter filters with a `400`, so the filter is validated client-side and a `TypeError` is thrown before any request is made.

- **Endpoint**: `GET /v2/users/search-sfw`
- **Response type**: [UserSearchType](./src/schemas/output/user-search/user-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const page = await moxfield.users.search('aur', { pageNumber: 1, pageSize: 20 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Results per page, 1–100 |

### `top(): Promise<UserTopType>`

Fetches the public top-users payload: `topNewestUsers`, `topViewedUsers`, `topFollowedUsers` and `spotlightUser`. The first three are user summaries (`userName`, `displayName`, `profileImageUrl` when available, `badges`); the spotlight is a full profile.

- **Endpoint**: `GET /v2/users/top`
- **Response type**: [UserTopType](./src/schemas/output/user-top/user-top.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const top = await moxfield.users.top();

for (const user of top.topViewedUsers) {
  console.log(user.userName);
}
```

> **Decks by user:** the users API has no dedicated decks endpoint; Moxfield's own profile page uses the public deck search with the `authorUserNames` filter. It only returns public decks. For the signed-in account's whole library, including private and unlisted decks, use `decks.list()`.

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const decks = await moxfield.deckSearch.searchTop({
  authorUserNames: ['Au57inC'],
  limit: 50,
});
```

## Hubs

Methods on `moxfield.hubs`.

### `list(options?: HubListOptions): Promise<HubSearchType>`

Lists the named categories a deck can belong to (`cEDH`, `Casual`, `Combo`, …) with the same pagination metadata as the other paginated helpers (`pageNumber`, `pageSize`, `totalPages`, `totalResults`, `data`). Each hub has a numeric `id`, `name`, `description`, `showsInDeckList`, `createdAtUtc` and `lastUpdatedAtUtc`.

`filter` is a **case-insensitive substring match** on the hub name, not an exact name: `commander` already finds `cEDH`, while `Com` finds nine hubs. An empty filter lists every hub.

Listing is the only hub read — there is no endpoint to fetch a single hub (`GET /v1/hubs/{id}` answers `405`). Once you have a hub name, pass it to the deck search:

- **Endpoint**: `GET /v1/hubs`
- **Response type**: [HubSearchType](./src/schemas/output/hub-search/hub-search.types.ts)

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const page = await moxfield.hubs.list({ filter: 'commander', pageNumber: 1, pageSize: 25 });
const cedh = page.data[0];

const decks = await moxfield.deckSearch.searchTop({ hubName: cedh?.name, limit: 50 });
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Hubs per page, 1–100 |
| `filter` | `string` | Case-insensitive substring match on the hub name (empty = no filter) |

## Sets

Methods on `moxfield.sets`. All three set reads are public and need no session.

### `get(code: string): Promise<{ set: SetType; cards: CardType[] }>`

Reads one set and the cards it contains (`GET /sets/{code}`). `code` is the set code (`abbreviation`), for example `lea`; a blank code is rejected with a `TypeError` before sending and the value is encoded once. An unknown code throws a `MoxfieldError` with status `404`. `set` has the same `SetType` shape as `list()` and `cards` carries full card payloads, the same `CardType` shape `cards.byId()` returns.

- **Endpoint**: `GET /sets/{code}`
- **Response type**: { set: [SetType](./src/schemas/output/set/set.types.ts); cards: [CardType](./src/schemas/output/card/card.types.ts)[] }

```typescript
const { cards, set } = await moxfield.sets.get('lea');

console.log(set.name, cards.length);
```

### `list(): Promise<SetType[]>`

Lists every set Moxfield knows (`GET /sets`). The answer is the whole array, not a page; each `SetType` carries its `id`, `name`, `abbreviation` (the set code), `setType`, `cardCount`, `isDigital`, `isFoilOnly`, `releasedAt`, `lastUpdatedAtUtc` and `imageSequence`. `releasedAt` and `lastUpdatedAtUtc` are `Date` values.

- **Endpoint**: `GET /sets`
- **Response type**: [SetType](./src/schemas/output/set/set.types.ts)[]

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const sets = await moxfield.sets.list();
const alpha = sets.find(set => set.abbreviation === 'lea');
```

### `upcoming(): Promise<SetType[]>`

Lists the sets Moxfield has announced but not released yet (`GET /sets/upcoming`). Each entry has the same `SetType` shape as `list()`, with `releasedAt` carrying the announced date.

- **Endpoint**: `GET /sets/upcoming`
- **Response type**: [SetType](./src/schemas/output/set/set.types.ts)[]

```typescript
const upcoming = await moxfield.sets.upcoming();

for (const set of upcoming) {
  console.log(set.abbreviation, set.name, set.releasedAt.toISOString().slice(0, 10));
}
```

## Tournaments

Methods on `moxfield.tournaments`. Both reads are public and need no session.

### `get(id: string): Promise<TournamentDetailType>`

Reads one tournament and the decks that finished in it (`GET /tournaments/{id}`). The response carries the tournament metadata plus `decks`, one entry per player with `playerName`, `rank`, `wins`, `losses` and the `DeckSearchItemType` of their deck. A blank id is rejected with a `TypeError`; an unknown id throws a `MoxfieldError` with status `404`.

- **Endpoint**: `GET /tournaments/{id}`
- **Response type**: [TournamentDetailType](./src/schemas/output/tournament-detail/tournament-detail.types.ts)

```typescript
const tournament = await moxfield.tournaments.get('L4Mwr');

console.log(tournament.name, tournament.decks[0]?.deck.name);
```

### `list(options?: TournamentListOptions): Promise<TournamentPageType>`

Lists tournaments page by page (`GET /tournaments`). Filters by `format`, `minDate`, `maxDate`, `minPlayers` and `maxPlayers`; pagination uses `pageNumber`/`pageSize`. Dates are returned as `Date` values in `when`, `createdAtUtc` and `lastUpdatedAtUtc`.

- **Endpoint**: `GET /tournaments`
- **Response type**: [TournamentPageType](./src/schemas/output/tournament-page/tournament-page.types.ts)

```typescript
const page = await moxfield.tournaments.list({ format: 'modern', minPlayers: 8, pageSize: 20 });

for (const tournament of page.data) {
  console.log(tournament.id, tournament.name, tournament.playerCount);
}
```

| Option | Type | Description |
|---|---|---|
| `pageNumber` | `number` | 1-based page number |
| `pageSize` | `number` | Page size, 1–100 |
| `format` | `string` | Moxfield format identifier, for example `modern` |
| `minDate` / `maxDate` | `string` | Date bounds for the tournament date |
| `minPlayers` / `maxPlayers` | `number` | Player-count bounds |

## Packages

Methods on `moxfield.packages`. Public views need no session; private views and `list()` require `auth`.

### `search(view?: PackageSearchView, options?: PackageSearchOptions): Promise<PackageSearchType>`

Searches packages in one view:

| View | Endpoint | Auth |
|---|---|---|
| `sfw` (default) | `GET /v1/packages/search-sfw` | public |
| `all` | `GET /v1/packages/search` | public |
| `liked` | `GET /v1/packages/liked/search` | required |
| `followed` | `GET /v1/packages/followed/search` | required |
| `bookmarked` | `GET /v1/packages/bookmarked/search` | required |
| `personal` | `GET /v1/packages/personal/search` | required |

`q` is an alias for `deckName`; `filter`, pagination and sorting accept the same shorthands as deck search. Each result is a `PackageType`, the deck-search shape with `format: "package"`.

- **Endpoints**: `GET /v1/packages/search-sfw`, `GET /v1/packages/search`, `GET /v1/packages/liked/search`, `GET /v1/packages/followed/search`, `GET /v1/packages/bookmarked/search`, `GET /v1/packages/personal/search`
- **Response type**: [PackageSearchType](./src/schemas/output/package-search/package-search.types.ts)

```typescript
const page = await moxfield.packages.search('sfw', { filter: 'combo', pageSize: 10 });

for (const item of page.data) {
  console.log(item.publicId, item.name);
}
```

| Option | Type | Description |
|---|---|---|
| `deckName` | `string` | Package name filter |
| `filter` | `string` | Free-text filter forwarded to Moxfield |
| `q` | `string` | Alias for `deckName` |
| `sort` | `'mostLiked' \| 'mostViewed' \| 'recent'` | Convenience sort shorthand |
| `sortType` | `DeckSearchSortType` | Sort field |
| `sortDirection` | `'ascending' \| 'descending'` | Sort direction |
| `pageNumber` | `number` | Page to fetch (default: `1`) |
| `pageSize` | `number` | Page size, 1–100 |

### `list(): Promise<PackageListType>`

Reads the signed-in package dashboard (`GET /v1/packages`): `owned` and `liked` package arrays plus `pinnedPackageIds`. Needs `auth`.

- **Endpoint**: `GET /v1/packages`
- **Response type**: [PackageListType](./src/schemas/output/package-list/package-list.types.ts)

```typescript
const dashboard = await moxfield.packages.list();

console.log(dashboard.owned.length, dashboard.pinnedPackageIds);
```

### `create(options: PackageCreateOptions): Promise<void>`

Creates a package (`POST /v2/packages`) with `name`, `visibility` and the optional `description`, `mainboard`/`sideboard` decklist text and `pricingProvider`. Needs `auth`; Moxfield answers without a body, so call `list()` or `search()` to read the result.

- **Endpoint**: `POST /v2/packages`
- **Response type**: `void`

```typescript
await moxfield.packages.create({
  description: 'Mana ramp package',
  mainboard: '1 Sol Ring\n1 Arcane Signet',
  name: 'Ramp',
  pricingProvider: 'cardkingdom',
  visibility: 'public',
});
```

| Option | Type | Description |
|---|---|---|
| `name` | `string` | Package name; trimmed and required |
| `visibility` | `VisibilityType` | Package visibility |
| `description` | `string` | Optional description |
| `mainboard` | `string` | Optional mainboard decklist text |
| `sideboard` | `string` | Optional sideboard decklist text |
| `pricingProvider` | `string` | Affiliate pricing provider |

### `apply(publicId: string, deckPublicId: string): Promise<void>`

Applies one package to a deck (`POST /v2/packages/{publicId}/apply-to/{deckPublicId}`). Both identifiers are trimmed, encoded and required; needs `auth` and answers without a body.

- **Endpoint**: `POST /v2/packages/{publicId}/apply-to/{deckPublicId}`
- **Response type**: `void`

```typescript
await moxfield.packages.apply('pkg-public-id', 'deck-public-id');
```

### `pin(packageId: string): Promise<void>`

Pins one package (`POST /packages/pins/{id}`). `packageId` is the **internal** package `id` from `search()`/`list()` (not `publicId`). Needs `auth`, rejects a blank id and answers without a body.

- **Endpoint**: `POST /packages/pins/{id}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.packages.pin('rQGGgR');
```

### `unpin(packageId: string): Promise<void>`

Unpins one package (`DELETE /packages/pins/{id}`). `packageId` is the internal package `id`, not `publicId`. Needs `auth`, rejects a blank id and answers without a body.

- **Endpoint**: `DELETE /packages/pins/{id}`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.packages.unpin('rQGGgR');
```

### `reorderPins(packageIds: string[]): Promise<void>`

Rewrites the pinned package order (`PUT /packages/pins/order`, body `{ packageIds }`). Every entry must be an internal package `id`, not `publicId`. Needs `auth`, rejects blank ids and answers without a body.

- **Endpoint**: `PUT /packages/pins/order`
- **Auth**: required
- **Response type**: `void`

```typescript
await moxfield.packages.reorderPins(['rQGGgR', 'pkg-2']);
```

## Commander

Methods on `moxfield.commander`. All three endpoints answer with `{ cards: { [uniqueCardId]: Card } }`; the helpers unwrap that record and return a plain `CardType[]`, so callers never handle the map. Each card keeps its own `id`, `uniqueCardId`, name, set and the rest of the card metadata.

### `gameChangers(): Promise<CardType[]>`

Fetches the Commander bracket game changer list.

- **Endpoint**: `GET /v1/commander/game-changers`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)[]

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const gameChangers = await moxfield.commander.gameChangers();
for (const card of gameChangers) {
  console.log(card.name);
}
```

### `extraTurns(): Promise<CardType[]>`

Fetches the Commander bracket extra turn list.

- **Endpoint**: `GET /v1/commander/extra-turns`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)[]

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const extraTurns = await moxfield.commander.extraTurns();
```

### `massLandDenial(): Promise<CardType[]>`

Fetches the Commander bracket mass land denial list.

- **Endpoint**: `GET /v1/commander/mass-land-denial`
- **Response type**: [CardType](./src/schemas/output/card/card.types.ts)[]

```typescript
import MoxfieldApi from 'moxfield-api';

const moxfield = new MoxfieldApi();

const landDenial = await moxfield.commander.massLandDenial();
```

> The `/v1/startup/anonymous` endpoint returns the same lists keyed by ids only (plus a tutors list); use `startup.anonymous()` to read them.

## MCP server

The `moxfield-api-mcp` binary exposes the library over MCP stdio. Run it with
`@modelcontextprotocol/server` and `node-tls-client` as optional peers (see the
README for the `npx` configuration). Tools return compact summaries by default
and accept `detail: "full"` or a top-level `fields` list when the raw payload is
needed.

Public deck tools:

| Tool | Library method |
|---|---|
| `get_deck` | `deckList.findById` |
| `export_deck` | `deckList.export` |
| `get_deck_comments` | `deckList.comments` |
| `get_comment_replies` | `deckList.replies` |
| `get_deck_history` | `deckList.history` |
| `filter_deck_cards` | `deckList.filter` |
| `get_deck_primer` | `deckList.primer` |
| `search_decks` | `deckSearch.search` |
| `search_decks_top` | `deckSearch.searchTop` |
| `list_hubs` | `hubs.list` |

Public lookup tools:

| Tool | Library method |
|---|---|
| `get_user` | `users.findById` |
| `search_users` | `users.search` |
| `get_top_users` | `users.top` |
| `find_cards_by_name` | `cardsNamed.findByName` |
| `find_first_card_by_name` | `cardsNamed.findFirstByName` |
| `list_commander_game_changers` | `commander.gameChangers` |
| `list_commander_extra_turns` | `commander.extraTurns` |
| `list_commander_mass_land_denial` | `commander.massLandDenial` |
| `preview_remote_deck` | `decks.remotePreview` |
| `get_deck_edhrec` | `decks.edhrec` |

Public card tools (compact card summaries by default; `detail: "full"`/`fields` opt
into raw payloads):

| Tool | Library method |
|---|---|
| `get_card_by_id` | `cards.byId` |
| `get_card_by_set` | `cards.bySet` |
| `get_cheapest_printings` | `cards.cheapestPrintings` |
| `get_card_details` | `cards.details` |
| `get_card_editions` | `cards.editions` |
| `lookup_card` | `cards.lookup` |
| `get_card_by_name_fuzzy` | `cards.named` |
| `get_card_prices` | `cards.prices` |
| `get_card_rulings` | `cards.rulings` |
| `scan_card` | `cards.scan` |
| `search_cards` | `cards.search` |

Public set tools (compact set and card summaries by default; `detail: "full"`/`fields`
opt into raw payloads):

| Tool | Library method |
|---|---|
| `list_sets` | `sets.list` |
| `list_upcoming_sets` | `sets.upcoming` |
| `get_set` | `sets.get` |

Public tournament tools (compact tournament summaries by default; `detail: "full"`/`fields`
opt into raw payloads):

| Tool | Library method |
|---|---|
| `list_tournaments` | `tournaments.list` |
| `get_tournament` | `tournaments.get` |

Public and authenticated package read tools (compact package summaries by default;
private views and `list_packages` require a session):

| Tool | Library method |
|---|---|
| `search_packages` | `packages.search` |
| `list_packages` | `packages.list` |

Package write tools (every call needs a session; `apply_package` changes the
target deck and `unpin_package`/`reorder_pinned_packages` rewrite pins):

| Tool | Library method |
|---|---|
| `create_package` | `packages.create` |
| `apply_package` | `packages.apply` |
| `pin_package` | `packages.pin` |
| `unpin_package` | `packages.unpin` |
| `reorder_pinned_packages` | `packages.reorderPins` |

Public anonymous bootstrap tool (compact counts by default; `detail: "full"`/`fields`
opt into the raw lists and categories):

| Tool | Library method |
|---|---|
| `get_anonymous_startup` | `startup.anonymous` |

Curated list tools (every call needs a session; reads project compactly by
default and accept `detail`/`fields`):

| Tool | Library method |
|---|---|
| `list_curated_decks` | `curatedDecks.list` |
| `list_curated_decks_by_user` | `curatedDecks.byUser` |
| `get_curated_deck` | `curatedDecks.get` |
| `list_curated_deck_decks` | `curatedDecks.decks` |
| `get_curated_deck_viewer` | `curatedDecks.viewer` |
| `create_curated_deck` | `curatedDecks.create` |
| `update_curated_deck` | `curatedDecks.update` |
| `delete_curated_deck` | `curatedDecks.delete` |
| `add_deck_to_curated_deck` | `curatedDecks.addDeck` |
| `remove_deck_from_curated_deck` | `curatedDecks.removeDeck` |
| `like_curated_deck` | `curatedDecks.like` |
| `unlike_curated_deck` | `curatedDecks.unlike` |

Authenticated account and library read tools (require a session; account
context responses never include access/refresh tokens; `get_deck_bulk_edit`
also returns `commanders` and `partners` decklist lines from the full deck):

| Tool | Library method |
|---|---|
| `get_account_context` | `account.startup` |
| `get_notification_preferences` | `account.notificationPreferences` |
| `list_notifications` | `notifications.list` |
| `get_unread_notifications_count` | `notifications.unreadCount` |
| `logout_account` | `account.logout` |
| `logout_account_everywhere` | `account.logoutEverywhere` |
| `get_deck_bookmarks` | `decks.bookmarks` |
| `get_deck_viewer` | `decks.viewer` |
| `get_deck_bulk_edit` | `decks.bulkEdit` |
| `search_liked_decks` | `decks.searchLiked` |
| `search_followed_decks` | `decks.searchFollowed` |
| `search_personal_decks` | `decks.searchPersonal` |
| `search_bookmarked_decks` | `decks.searchBookmarked` |
| `list_folders` | `decks.folders` |
| `list_my_decks` | `decks.list` |

Authenticated collection, wishlist and trade binder read tools (project
collection items, preferred printings and binder pages compactly by default):

| Tool | Library method |
|---|---|
| `search_collection` | `collection.search` |
| `search_public_collection` | `collection.searchPublic` (needs no session) |
| `get_wishlist` | `wishlist.get` |
| `list_preferred_printings` | `wishlist.preferredPrintings` |
| `get_preferred_printing` | `wishlist.preferredPrinting` |
| `list_trade_binders` | `tradeBinders.list` |
| `get_trade_binder` | `tradeBinders.get` |

Authenticated trade binder write tools (`search_trade_binder_cards` is the
task-named alias of `get_trade_binder` for `tradeBinders.get`):

| Tool | Library method |
|---|---|
| `create_trade_binder` | `tradeBinders.create` |
| `update_trade_binder` | `tradeBinders.update` |
| `delete_trade_binder` | `tradeBinders.delete` |
| `search_trade_binder_cards` | `tradeBinders.get` |

Authenticated preferred printing write tools:

| Tool | Library method |
|---|---|
| `set_preferred_printing` | `wishlist.setPreferredPrinting` |
| `remove_preferred_printing` | `wishlist.removePreferredPrinting` |
| `clear_preferred_printings` | `wishlist.clearPreferredPrintings` |
| `import_preferred_printings_from_collection` | `wishlist.importFromCollection` |

Authenticated collection import and download tools:

| Tool | Library method |
|---|---|
| `import_deck_to_collection` | `collection.importDeck` |
| `import_profile_to_collection` | `collection.importProfile` |
| `import_file_to_collection` | `collection.importFile` (base64 `contentBase64` + `filename` input) |
| `download_collection` | `collection.download` |

Authenticated collection write and bulk tools (mutations return the updated
collection item or `{ success: true }`):

| Tool | Library method |
|---|---|
| `add_collection_card` | `collection.add` |
| `update_collection_card` | `collection.update` |
| `remove_collection_card` | `collection.remove` |
| `clear_collection` | `collection.clear` |
| `bulk_remove_collection` | `collection.bulkRemove` |
| `bulk_move_collection_to_trade_binder` | `collection.bulkMoveToTradeBinder` |
| `bulk_remove_collection_from_trade_binder` | `collection.bulkRemoveFromTradeBinder` |

Authenticated deck lifecycle and configuration tools:

| Tool | Library method |
|---|---|
| `create_deck` | `decks.create` |
| `clone_deck` | `decks.clone` |
| `import_deck_text` | `decks.importText` |
| `import_deck_file` | `decks.importFile` (base64 `contentBase64` + `filename` input) |
| `set_deck_primer` | `decks.setPrimer` |
| `set_deck_bracket` | `decks.setBracket` |
| `set_card_tags` | `decks.setCardTags` |
| `delete_deck` | `decks.delete` |
| `update_deck` | `decks.update` |
| `set_deck_visibility` | `decks.setVisibility` |
| `save_deck_boards` | `decks.saveBoards` |
| `set_deck_view_settings` | `decks.setViewSettings` |
| `reset_deck_view_settings` | `decks.resetViewSettings` |
| `set_my_deck_view_settings` | `decks.setMyViewSettings` |
| `reset_my_deck_view_settings` | `decks.resetMyViewSettings` |

Authenticated deck card and override tools:

| Tool | Library method |
|---|---|
| `add_card` | `decks.addCard` |
| `update_card` | `decks.updateCard` |
| `remove_card` | `decks.removeCard` |
| `move_card` | `decks.moveCard` |
| `set_commanders` | `decks.setCommanders` |
| `set_companion` / `unset_companion` | `decks.setCompanion` / `decks.unsetCompanion` |
| `set_finish` | `decks.setFinish` |
| `set_edition` | `decks.setEdition` |
| `use_cheapest` / `use_cheapest_card` / `use_preferred` | `decks.useCheapest` / `decks.useCheapestCard` / `decks.usePreferred` |
| `set_cmc_override` / `unset_cmc_override` | `decks.setCmcOverride` / `decks.unsetCmcOverride` |
| `set_mana_cost_override` / `unset_mana_cost_override` | `decks.setManaCostOverride` / `decks.unsetManaCostOverride` |
| `set_primary_type_override` / `unset_primary_type_override` | `decks.setPrimaryTypeOverride` / `decks.unsetPrimaryTypeOverride` |
| `set_color_identity_override` / `unset_color_identity_override` | `decks.setColorIdentityOverride` / `decks.unsetColorIdentityOverride` |
| `include_color` / `exclude_color` | `decks.includeColor` / `decks.excludeColor` |

Authenticated organization and co-author tools:

| Tool | Library method |
|---|---|
| `pin_deck` / `unpin_deck` / `reorder_pinned_decks` | `decks.pin` / `decks.unpin` / `decks.reorderPins` |
| `bookmark_deck` / `unbookmark_deck` | `decks.bookmark` / `decks.unbookmark` |
| `create_folder` / `update_folder` / `delete_folder` | `decks.createFolder` / `decks.updateFolder` / `decks.deleteFolder` |
| `add_deck_to_folder` / `remove_deck_from_folder` | `decks.addDeckToFolder` / `decks.removeDeckFromFolder` |
| `list_author_requests` | `decks.authorRequests` |
| `request_deck_author` | `decks.requestAuthor` |
| `accept_author_request` / `reject_author_request` | `decks.acceptAuthorRequest` / `decks.rejectAuthorRequest` |
| `remove_deck_author` / `allow_deck_editing` | `decks.removeAuthor` / `decks.allowEditing` |

Authenticated social, comment and card-tag tools:

| Tool | Library method |
|---|---|
| `like_deck` / `unlike_deck` | `decks.like` / `decks.unlike` |
| `add_deck_comment` | `decks.addComment` |
| `edit_comment` / `delete_comment` | `comments.edit` / `comments.delete` |
| `reply_to_comment` | `comments.reply` |
| `like_comment` / `unlike_comment` | `comments.like` / `comments.unlike` |
| `list_card_tags` / `update_card_tag` / `delete_card_tag` | `tags.list` / `tags.update` / `tags.delete` |
| `rename_card_tags` | `tags.rename` |
| `delete_all_card_tags` / `delete_global_card_tags` / `delete_deck_card_tags` | `tags.deleteAll` / `tags.deleteGlobal` / `tags.deleteDeck` |
| `recent_card_tags` / `recent_deck_tags` | `tags.recentCardTags` / `tags.recentDeckTags` |

## Running outside a browser

Moxfield is behind Cloudflare, which rejects non-browser TLS fingerprints with `403 text/html`. The library sends a browser `User-Agent`, but that is not enough: `fetch` in Node and Bun is blocked even from a residential IP, while a browser (or a client with a browser TLS stack) is not.

Inject a transport that passes Cloudflare:

```typescript
import MoxfieldApi from 'moxfield-api';
import { ClientIdentifier, initTLS, Session } from 'node-tls-client';

await initTLS();
const session = new Session({ clientIdentifier: ClientIdentifier.chrome_131 });

const moxfield = new MoxfieldApi({
  fetcher: async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const headers = Object.fromEntries(new Headers(init?.headers));
    const response = await session.get(url, { headers });

    return new Response(response.body, { headers: response.headers, status: response.status });
  },
});
```

`node-tls-client` downloads a native binary on first use, so it is a dependency of your application, not of this package. A `curl` subprocess works too, at the cost of one process per request. The library keeps adding its browser headers, retry and typed errors on top of the injected transport.

### Cloudflare-friendly defaults

Every request (including `account.startup()` and the session refresh) carries the web client's browser headers by default: `User-Agent` (Chrome 150), `x-moxfield-version`, `Accept`, `Accept-Language`, `Origin`, `Referer`, `Sec-Fetch-*` and `sec-ch-ua`. Override any of them per API instance with `headers`:

```typescript
const moxfield = new MoxfieldApi({
  headers: { 'x-moxfield-version': '2026.12.20.1' },
});
```

`MoxfieldApi` can throttle every request of an instance, including session startup and refresh, to avoid bursty traffic:

```typescript
const moxfield = new MoxfieldApi({
  throttle: { maxConcurrency: 2, minIntervalMs: 250 },
});
```

The MCP server enables this by default (`MOXFIELD_RATE_LIMIT_MS=250`, `MOXFIELD_MAX_CONCURRENCY=2`). The TLS transports use the `chrome_150` profile and matching User-Agent by default; in MCP/e2e override them with `MOXFIELD_TLS_PROFILE` and `MOXFIELD_USER_AGENT`. `RetryFetcher` retries `429` with `Retry-After` or exponential backoff with jitter, and never retries a `403`.

When the IP is blocked by Cloudflare, configure a proxy for the MCP server with `--proxy <url>` or `MOXFIELD_PROXY_URL` (HTTP/SOCKS5, also honored by the e2e fetchers). For a custom library transport, pass `proxy` to `node-tls-client`:

```typescript
import process from 'node:process';

const session = new Session({
  clientIdentifier: ClientIdentifier.chrome_150,
  proxy: process.env.MOXFIELD_PROXY_URL,
});
```

A Cloudflare `403 text/html` block page now throws `CloudflareBlockedError` (status `403`, exported by both method entrypoints) instead of being reported as an invalid session; the MCP tool error includes the status and the cooldown/proxy hint. Browser cookies such as `cf_clearance` are intentionally not read or stored.

## MCP Phase 5 tools

Authenticated MCP tools added with the account phase include `get_notification_preferences` (`account.notificationPreferences()`), `list_notifications` (`notifications.list()`) and `get_unread_notifications_count` (`notifications.unreadCount()`); the moderator-only `account.details()` endpoint is not exposed.

### MCP user relation tools

- `list_following_users` (`users.follows()`), `list_blocked_users`, `list_muted_users`, `list_user_followers`, `list_user_following` and `get_user_dashboard`.
- Follower and following tools are public; the account relation tools require the MCP auth file.

```typescript
await client.callTool({ arguments: {}, name: 'list_following_users' });
```

### MCP user relation write tools

- `follow_user`, `unfollow_user`, `block_user`, `unblock_user` (by blocked entry id), `mute_user` and `unmute_user`.
- All require the MCP auth file, validate non-empty inputs and report their destructive effect.

```typescript
await client.callTool({ arguments: { username: 'friend' }, name: 'follow_user' });
```

### MCP notification write tools

- `mark_all_notifications_read` marks all notifications read; `set_notification_preferences` replaces the delivery preferences using the shared notification preference schema.
- Both require the MCP auth file and validate their inputs; mutating tools report their destructive effect.

```typescript
await client.callTool({ arguments: {}, name: 'mark_all_notifications_read' });
```

### MCP profile write tools

- `update_profile`, `set_profile_image`, `delete_profile_image`, `set_profile_banner`, `delete_profile_banner`, `set_date_of_birth`, `set_collection_visibility`, `set_content_preferences`, `set_view_settings` and `set_user_preferences`.
- Image uploads accept base64 content and a filename; every tool requires the MCP auth file and validates its input.

```typescript
await client.callTool({ arguments: { displayName: 'MoxfieldTester' }, name: 'update_profile' });
