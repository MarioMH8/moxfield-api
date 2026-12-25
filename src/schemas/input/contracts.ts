import { z } from 'zod';

import AccountViewSettingsSchema from '../output/account-view-settings/account-view-settings.schema';
import BoardTypeSchema from '../output/board-type/board-type.schema';
import ColorIdentitySchema from '../output/color-identity/color-identity.schema';
import FinishSchema from '../output/finish/finish.schema';
import NotificationPreferencesSchema from '../output/notification-preferences/notification-preferences.schema';
import VisibilitySchema from '../output/visibility/visibility.schema';
import ProfileUpdateOptionsSchema from './account/profile-update-options.schema';
import CardTagDeleteOptionsSchema from './card-tags/card-tag-delete-options.schema';
import CardTagUpdateOptionsSchema from './card-tags/card-tag-update-options.schema';
import CardTagsOptionsSchema from './card-tags/card-tags-options.schema';
import CardLookupOptionsSchema from './cards/card-lookup-options.schema';
import CardNamedOptionsSchema from './cards/card-named-options.schema';
import CardScanOptionsSchema from './cards/card-scan-options.schema';
import CardSearchOptionsSchema from './cards/card-search-options.schema';
import CollectionAddOptionsSchema from './collections/collection-add-options.schema';
import CollectionBulkMoveOptionsSchema from './collections/collection-bulk-move-options.schema';
import CollectionBulkOptionsSchema from './collections/collection-bulk-options.schema';
import CollectionImportOptionsSchema from './collections/collection-import-options.schema';
import CollectionSearchOptionsSchema from './collections/collection-search-options.schema';
import CollectionUpdateOptionsSchema from './collections/collection-update-options.schema';
import CommentDeleteOptionsSchema from './comments/comment-delete-options.schema';
import type { InputContractKey } from './contract-names';
import CuratedDeckAddDeckOptionsSchema from './curated-decks/curated-deck-add-deck-options.schema';
import CuratedDeckCreateOptionsSchema from './curated-decks/curated-deck-create-options.schema';
import CuratedDeckListOptionsSchema from './curated-decks/curated-deck-list-options.schema';
import CuratedDeckUpdateOptionsSchema from './curated-decks/curated-deck-update-options.schema';
import DeckCommentRepliesOptionsSchema from './deck-list/deck-comment-replies-options.schema';
import DeckCommentsOptionsSchema from './deck-list/deck-comments-options.schema';
import DeckExportFormatSchema from './deck-list/deck-export-format.schema';
import DeckHistoryOptionsSchema from './deck-list/deck-history-options.schema';
import DeckReferenceSchema from './deck-reference/deck-reference.schema';
import DeckSearchOptionsSchema from './deck-search/deck-search-options.schema';
import DeckSearchTopOptionsSchema from './deck-search/deck-search-top-options.schema';
import DeckBracketOptionsSchema from './decks/deck-bracket-options.schema';
import DeckCardAddOptionsSchema from './decks/deck-card-add-options.schema';
import DeckCardEditionOptionsSchema from './decks/deck-card-edition-options.schema';
import DeckCardMoveOptionsSchema from './decks/deck-card-move-options.schema';
import DeckCardUpdateOptionsSchema from './decks/deck-card-update-options.schema';
import DeckCheapestOptionsSchema from './decks/deck-cheapest-options.schema';
import DeckCloneOptionsSchema from './decks/deck-clone-options.schema';
import DeckCommandersOptionsSchema from './decks/deck-commanders-options.schema';
import DeckCreateOptionsSchema from './decks/deck-create-options.schema';
import DeckEdhrecOptionsSchema from './decks/deck-edhrec-options.schema';
import DeckFoldersOptionsSchema from './decks/deck-folders-options.schema';
import DeckImportOptionsSchema from './decks/deck-import-options.schema';
import DeckRemotePreviewOptionsSchema from './decks/deck-remote-preview-options.schema';
import DeckSaveBoardsOptionsSchema from './decks/deck-save-boards-options.schema';
import DeckUpdateOptionsSchema from './decks/deck-update-options.schema';
import DeckViewSettingsOptionsSchema from './decks/deck-view-settings-options.schema';
import LibrarySearchOptionsSchema from './decks/library-search-options.schema';
import HubListOptionsSchema from './hubs/hub-list-options.schema';
import { nonEmptyString } from './internal';
import NotificationFeedOptionsSchema from './notifications/notification-feed-options.schema';
import PackageCreateOptionsSchema from './packages/package-create-options.schema';
import PackageSearchOptionsSchema from './packages/package-search-options.schema';
import PackageSearchViewSchema from './packages/package-search-view.schema';
import PaginationOptionsSchema from './pagination/pagination-options.schema';
import TournamentListOptionsSchema from './tournaments/tournament-list-options.schema';
import TradeBinderCreateOptionsSchema from './trade-binders/trade-binder-create-options.schema';
import TradeBinderDeleteOptionsSchema from './trade-binders/trade-binder-delete-options.schema';
import TradeBinderUpdateOptionsSchema from './trade-binders/trade-binder-update-options.schema';
import UserDashboardOptionsSchema from './users/user-dashboard-options.schema';
import UserSearchOptionsSchema from './users/user-search-options.schema';
import PreferredPrintingSetOptionsSchema from './wishlist/preferred-printing-set-options.schema';
import PreferredPrintingsImportOptionsSchema from './wishlist/preferred-printings-import-options.schema';
import PreferredPrintingsOptionsSchema from './wishlist/preferred-printings-options.schema';

const identifier = nonEmptyString;
const preferenceValue = z.union([z.string(), z.number(), z.boolean()]);
const positiveCount = z.number().int().min(1).max(100);
const idOrUrl = nonEmptyString.describe('Public deck id or full Moxfield deck URL.');
const userSearchFilter = z
	.string()
	.min(3)
	.regex(/\S/, { message: 'must not be blank' })
	.describe('Free-text user name filter (at least 3 characters).');

const INPUT_CONTRACTS = {
	accountDeleteBanner: z.strictObject({}),
	accountDeleteProfileImage: z.strictObject({}),
	accountNotificationPreferences: z.strictObject({}),
	accountSetBanner: z.strictObject({ file: z.instanceof(Blob) }),
	accountSetCollectionVisibility: z.strictObject({ collectionVisibility: VisibilitySchema }),
	accountSetContentPreferences: z.strictObject({ matureContentPref: identifier }),
	accountSetDateOfBirth: z.strictObject({ dateOfBirth: identifier }),
	accountSetProfileImage: z.strictObject({ file: z.instanceof(Blob) }),
	accountSetUserPreferences: z.strictObject({
		preferences: z.record(z.string(), preferenceValue).refine(value => Object.keys(value).length > 0, {
			message: 'must have at least one preference',
		}),
	}),
	accountSetViewSettings: z.strictObject({ settings: AccountViewSettingsSchema }),
	accountUpdateProfile: z.strictObject({ options: ProfileUpdateOptionsSchema }),
	cardsById: z.strictObject({ id: identifier }),
	cardsBySet: z.strictObject({ collectorNumber: z.union([z.number(), z.string()]), set: identifier }),
	cardsCheapestPrintings: z.strictObject({ uniqueCardIds: z.array(identifier).min(1) }),
	cardsDetails: z.strictObject({ id: identifier }),
	cardsEditions: z.strictObject({ uniqueCardId: identifier }),
	cardsLookup: z.strictObject({ options: CardLookupOptionsSchema }),
	cardsNamedFindByName: z.strictObject({ count: positiveCount, q: identifier }),
	cardsNamedFuzzy: z.strictObject({ fuzzy: identifier, options: CardNamedOptionsSchema }),
	cardsPrices: z.strictObject({ id: identifier }),
	cardsRulings: z.strictObject({ uniqueCardId: identifier }),
	cardsScan: z.strictObject({ name: identifier, options: CardScanOptionsSchema }),
	cardsSearch: z.strictObject({ options: CardSearchOptionsSchema, query: identifier }),
	collectionAdd: z.strictObject({ options: CollectionAddOptionsSchema }),
	collectionBulkMoveToTradeBinder: z.strictObject({ options: CollectionBulkMoveOptionsSchema }),
	collectionBulkRemove: z.strictObject({ options: CollectionBulkOptionsSchema }),
	collectionBulkRemoveFromTradeBinder: z.strictObject({ options: CollectionBulkOptionsSchema }),
	collectionImportDeck: z.strictObject({ options: CollectionImportOptionsSchema, publicDeckId: identifier }),
	collectionImportFile: z.strictObject({ file: z.instanceof(Blob), options: CollectionImportOptionsSchema }),
	collectionImportProfile: z.strictObject({ options: CollectionImportOptionsSchema, username: identifier }),
	collectionRemove: z.strictObject({ id: identifier }),
	collectionSearch: z.strictObject({ options: CollectionSearchOptionsSchema }),
	collectionSearchPublic: z.strictObject({
		options: CollectionSearchOptionsSchema,
		publicId: identifier,
	}),
	collectionUpdate: z.strictObject({ id: identifier, options: CollectionUpdateOptionsSchema }),
	commentsDelete: z.strictObject({ commentId: identifier, options: CommentDeleteOptionsSchema }),
	commentsEdit: z.strictObject({ commentId: identifier, text: identifier }),
	commentsLike: z.strictObject({ commentId: identifier }),
	commentsReply: z.strictObject({ commentId: identifier, text: identifier }),
	commentsUnlike: z.strictObject({ commentId: identifier }),
	curatedDecksAddDeck: z.strictObject({ id: identifier, options: CuratedDeckAddDeckOptionsSchema }),
	curatedDecksByUser: z.strictObject({ options: CuratedDeckListOptionsSchema, username: identifier }),
	curatedDecksCreate: z.strictObject({ options: CuratedDeckCreateOptionsSchema }),
	curatedDecksDecks: z.strictObject({ id: identifier, options: PaginationOptionsSchema }),
	curatedDecksDelete: z.strictObject({ id: identifier }),
	curatedDecksGet: z.strictObject({ id: identifier }),
	curatedDecksLike: z.strictObject({ id: identifier }),
	curatedDecksList: z.strictObject({ options: CuratedDeckListOptionsSchema }),
	curatedDecksRemoveDeck: z.strictObject({ deckId: identifier, id: identifier }),
	curatedDecksUnlike: z.strictObject({ id: identifier }),
	curatedDecksUpdate: z.strictObject({ id: identifier, options: CuratedDeckUpdateOptionsSchema }),
	curatedDecksViewer: z.strictObject({ id: identifier }),
	deckListComments: z.strictObject({ idOrUrl, options: DeckCommentsOptionsSchema }),
	deckListExport: z.strictObject({ format: DeckExportFormatSchema, idOrUrl }),
	deckListFilter: z.strictObject({ idOrUrl, query: identifier }),
	deckListFindById: z.strictObject({ id: identifier }),
	deckListHistory: z.strictObject({ idOrUrl, options: DeckHistoryOptionsSchema }),
	deckListPrimer: z.strictObject({ idOrUrl }),
	deckListReplies: z.strictObject({ commentId: identifier, options: DeckCommentRepliesOptionsSchema }),
	decksAcceptAuthorRequest: z.strictObject({ internalId: identifier }),
	decksAddCard: z.strictObject({
		board: BoardTypeSchema,
		deck: DeckReferenceSchema,
		options: DeckCardAddOptionsSchema,
	}),
	decksAddComment: z.strictObject({ publicId: identifier, text: identifier }),
	decksAddDeckToFolder: z.strictObject({ deckId: identifier, folderId: identifier }),
	decksAllowEditing: z.strictObject({ deck: DeckReferenceSchema }),
	decksBookmark: z.strictObject({ internalId: identifier }),
	decksBookmarks: z.strictObject({ internalId: identifier }),
	decksBulkEdit: z.strictObject({ publicId: identifier }),
	decksClone: z.strictObject({ options: DeckCloneOptionsSchema, publicId: identifier }),
	decksCreate: z.strictObject({ options: DeckCreateOptionsSchema }),
	decksCreateFolder: z.strictObject({ name: identifier }),
	decksDelete: z.strictObject({ internalId: identifier }),
	decksDeleteFolder: z.strictObject({ folderId: identifier }),
	deckSearchSearch: z.strictObject({ options: DeckSearchOptionsSchema }),
	deckSearchSearchTop: z.strictObject({ options: DeckSearchTopOptionsSchema }),
	decksEdhrec: z.strictObject({ options: DeckEdhrecOptionsSchema, publicDeckId: identifier }),
	decksExcludeColor: z.strictObject({ deck: DeckReferenceSchema, uniqueCardId: identifier }),
	decksFolders: z.strictObject({ options: DeckFoldersOptionsSchema }),
	decksImportFile: z.strictObject({
		file: z.instanceof(Blob),
		internalId: identifier,
		options: DeckImportOptionsSchema,
	}),
	decksImportText: z.strictObject({
		importText: identifier,
		internalId: identifier,
		options: DeckImportOptionsSchema,
	}),
	decksIncludeColor: z.strictObject({ deck: DeckReferenceSchema, uniqueCardId: identifier }),
	decksLike: z.strictObject({ publicId: identifier }),
	decksMoveCard: z.strictObject({
		cardId: identifier,
		deck: DeckReferenceSchema,
		options: DeckCardMoveOptionsSchema,
		source: BoardTypeSchema,
		target: BoardTypeSchema,
	}),
	decksPin: z.strictObject({ internalId: identifier }),
	decksRejectAuthorRequest: z.strictObject({ internalId: identifier }),
	decksRemotePreview: z.strictObject({
		options: DeckRemotePreviewOptionsSchema,
		remoteUrl: identifier,
	}),
	decksRemoveAuthor: z.strictObject({ deck: DeckReferenceSchema, username: identifier }),
	decksRemoveCard: z.strictObject({
		board: BoardTypeSchema,
		cardId: identifier,
		deck: DeckReferenceSchema,
	}),
	decksRemoveDeckFromFolder: z.strictObject({ deckId: identifier, folderId: identifier }),
	decksReorderPins: z.strictObject({ deckIds: z.array(identifier) }),
	decksRequestAuthor: z.strictObject({ deck: DeckReferenceSchema, username: identifier }),
	decksResetMyViewSettings: z.strictObject({ deck: DeckReferenceSchema }),
	decksResetViewSettings: z.strictObject({ deck: DeckReferenceSchema }),
	decksSaveBoards: z.strictObject({ deck: DeckReferenceSchema, options: DeckSaveBoardsOptionsSchema }),
	decksSearchBookmarked: z.strictObject({ options: LibrarySearchOptionsSchema }),
	decksSearchFollowed: z.strictObject({ options: LibrarySearchOptionsSchema }),
	decksSearchLiked: z.strictObject({ options: LibrarySearchOptionsSchema }),
	decksSearchPersonal: z.strictObject({ options: LibrarySearchOptionsSchema }),
	decksSetBracket: z.strictObject({ deck: DeckReferenceSchema, options: DeckBracketOptionsSchema }),
	decksSetCardTags: z.strictObject({
		cardId: identifier,
		deck: DeckReferenceSchema,
		tags: z.array(identifier),
	}),
	decksSetCmcOverride: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksSetColorIdentityOverride: z.strictObject({
		cardId: identifier,
		colors: z.array(ColorIdentitySchema),
		deck: DeckReferenceSchema,
	}),
	decksSetCommanders: z.strictObject({ deck: DeckReferenceSchema, options: DeckCommandersOptionsSchema }),
	decksSetCompanion: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksSetEdition: z.strictObject({
		cardId: identifier,
		deck: DeckReferenceSchema,
		options: DeckCardEditionOptionsSchema,
	}),
	decksSetFinish: z.strictObject({
		cardId: identifier,
		deck: DeckReferenceSchema,
		finish: FinishSchema,
	}),
	decksSetManaCostOverride: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksSetMyViewSettings: z.strictObject({
		deck: DeckReferenceSchema,
		options: DeckViewSettingsOptionsSchema,
	}),
	decksSetPrimaryTypeOverride: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksSetPrimer: z.strictObject({ content: z.string(), deck: DeckReferenceSchema }),
	decksSetViewSettings: z.strictObject({
		deck: DeckReferenceSchema,
		options: DeckViewSettingsOptionsSchema,
	}),
	decksSetVisibility: z.strictObject({
		deck: DeckReferenceSchema,
		visibility: VisibilitySchema,
	}),
	decksUnbookmark: z.strictObject({ internalId: identifier }),
	decksUnlike: z.strictObject({ publicId: identifier }),
	decksUnpin: z.strictObject({ internalId: identifier }),
	decksUnsetCmcOverride: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksUnsetColorIdentityOverride: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksUnsetCompanion: z.strictObject({ deck: DeckReferenceSchema }),
	decksUnsetManaCostOverride: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksUnsetPrimaryTypeOverride: z.strictObject({ cardId: identifier, deck: DeckReferenceSchema }),
	decksUpdate: z.strictObject({ deck: DeckReferenceSchema, options: DeckUpdateOptionsSchema }),
	decksUpdateCard: z.strictObject({
		board: BoardTypeSchema,
		cardId: identifier,
		deck: DeckReferenceSchema,
		options: DeckCardUpdateOptionsSchema,
	}),
	decksUpdateFolder: z.strictObject({ folderId: identifier, name: identifier }),
	decksUseCheapest: z.strictObject({ deck: DeckReferenceSchema, options: DeckCheapestOptionsSchema }),
	decksUseCheapestCard: z.strictObject({
		cardId: identifier,
		deck: DeckReferenceSchema,
		options: DeckCheapestOptionsSchema,
	}),
	decksUsePreferred: z.strictObject({ deck: DeckReferenceSchema }),
	decksViewer: z.strictObject({ publicId: identifier }),
	hubsList: z.strictObject({ options: HubListOptionsSchema }),
	notificationsList: z.strictObject({ options: NotificationFeedOptionsSchema }),
	notificationsMarkAllRead: z.strictObject({}),
	notificationsSetPreferences: z.strictObject({ preferences: NotificationPreferencesSchema }),
	packagesApply: z.strictObject({ deckPublicId: identifier, publicId: identifier }),
	packagesCreate: z.strictObject({ options: PackageCreateOptionsSchema }),
	packagesList: z.strictObject({}),
	packagesPin: z.strictObject({ packageId: identifier }),
	packagesReorderPins: z.strictObject({ packageIds: z.array(identifier) }),
	packagesSearch: z.strictObject({ options: PackageSearchOptionsSchema, view: PackageSearchViewSchema }),
	packagesUnpin: z.strictObject({ packageId: identifier }),
	setsGet: z.strictObject({ code: identifier }),
	tagsDelete: z.strictObject({ id: identifier, options: CardTagDeleteOptionsSchema }),
	tagsDeleteDeck: z.strictObject({ internalId: identifier }),
	tagsList: z.strictObject({ options: CardTagsOptionsSchema }),
	tagsRecentCards: z.strictObject({ options: PaginationOptionsSchema }),
	tagsRecentDeck: z.strictObject({ internalId: identifier, options: PaginationOptionsSchema }),
	tagsRename: z.strictObject({ newName: identifier, oldName: identifier }),
	tagsUpdate: z.strictObject({ id: identifier, options: CardTagUpdateOptionsSchema }),
	tournamentsGet: z.strictObject({ id: identifier }),
	tournamentsList: z.strictObject({ options: TournamentListOptionsSchema }),
	tradeBindersCreate: z.strictObject({ options: TradeBinderCreateOptionsSchema }),
	tradeBindersDelete: z.strictObject({ id: identifier, options: TradeBinderDeleteOptionsSchema }),
	tradeBindersGet: z.strictObject({ options: CollectionSearchOptionsSchema, publicId: identifier }),
	tradeBindersUpdate: z.strictObject({ id: identifier, options: TradeBinderUpdateOptionsSchema }),
	usersBlock: z.strictObject({ username: identifier }),
	usersBlocked: z.strictObject({}),
	usersDashboard: z.strictObject({ options: UserDashboardOptionsSchema }),
	usersFindById: z.strictObject({ username: identifier }),
	usersFollow: z.strictObject({ username: identifier }),
	usersFollowers: z.strictObject({ options: PaginationOptionsSchema, username: identifier }),
	usersFollowing: z.strictObject({ options: PaginationOptionsSchema, username: identifier }),
	usersFollows: z.strictObject({}),
	usersMute: z.strictObject({ username: identifier }),
	usersMuted: z.strictObject({}),
	usersSearch: z.strictObject({ filter: userSearchFilter, options: UserSearchOptionsSchema }),
	usersUnblock: z.strictObject({ id: identifier }),
	usersUnfollow: z.strictObject({ username: identifier }),
	usersUnmute: z.strictObject({ username: identifier }),
	wishlistImportFromCollection: z.strictObject({ options: PreferredPrintingsImportOptionsSchema }),
	wishlistPreferredPrinting: z.strictObject({ uniqueCardId: identifier }),
	wishlistPreferredPrintings: z.strictObject({ options: PreferredPrintingsOptionsSchema }),
	wishlistRemovePreferredPrinting: z.strictObject({ uniqueCardId: identifier }),
	wishlistSetPreferredPrinting: z.strictObject({
		options: PreferredPrintingSetOptionsSchema,
		uniqueCardId: identifier,
	}),
} satisfies Record<InputContractKey, { parse: (value: unknown) => unknown }>;

export default INPUT_CONTRACTS;
