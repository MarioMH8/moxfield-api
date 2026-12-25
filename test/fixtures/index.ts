import accountContext from './account-context.json';
import anonymousStartup from './anonymous-startup.json';
import author from './author.json';
import bookmarks from './bookmarks.json';
import cardById from './card-by-id.json';
import cardBySet from './card-by-set.json';
import cardCheapest from './card-cheapest.json';
import cardDetails from './card-details.json';
import cardEditions from './card-editions.json';
import cardLookup from './card-lookup.json';
import cardNamedFuzzy from './card-named-fuzzy.json';
import cardPriceHistory from './card-price-history.json';
import cardPrices from './card-prices.json';
import cardRulings from './card-rulings.json';
import cardScan from './card-scan.json';
import cardSearch from './card-search.json';
import cardTagNames from './card-tag-names.json';
import cardTagRenameResult from './card-tag-rename-result.json';
import cardTags from './card-tags.json';
import cardTagsDeleted from './card-tags-deleted.json';
import cardsNamed from './cards-named.json';
import collectionDownloadToken from './collection-download-token.json';
import collectionImport from './collection-import.json';
import collectionItem from './collection-item.json';
import collectionSearch from './collection-search.json';
import collectionSearchPublic from './collection-search-public.json';
import commentReplies from './comment-replies.json';
import curatedDeckCreated from './curated-deck-created.json';
import curatedDeckDecks from './curated-deck-decks.json';
import curatedDeckDetail from './curated-deck-detail.json';
import curatedDeckLists from './curated-deck-lists.json';
import curatedDeckViewer from './curated-deck-viewer.json';
import curatedDecksByUser from './curated-decks-by-user.json';
import commanderExtraTurns from './commander-extra-turns.json';
import commanderGameChangers from './commander-game-changers.json';
import commanderMassLandDenial from './commander-mass-land-denial.json';
import deckBracket from './deck-bracket.json';
import deckBulkEdit from './deck-bulk-edit.json';
import deckBulkEditResult from './deck-bulk-edit-result.json';
import deckCardAdd from './deck-card-add.json';
import deckCardCheapest from './deck-card-cheapest.json';
import deckCardEdition from './deck-card-edition.json';
import deckCardFinish from './deck-card-finish.json';
import deckCardMove from './deck-card-move.json';
import deckCardRemoval from './deck-card-removal.json';
import deckCardUpdate from './deck-card-update.json';
import deckCloned from './deck-cloned.json';
import deckCommanders from './deck-commanders.json';
import deckCompanion from './deck-companion.json';
import deckComments from './deck-comments.json';
import deckCreated from './deck-created.json';
import deckEdhrec from './deck-edhrec.json';
import deckFilter from './deck-filter.json';
import deckFolder from './deck-folder.json';
import deckFolders from './deck-folders.json';
import deckHistory from './deck-history.json';
import deckImported from './deck-imported.json';
import deckList from './deck.json';
import deckPrimer from './deck-primer.json';
import deckRemotePreview from './deck-remote-preview.json';
import deckSearchEmptyPage from './deck-search-empty.json';
import deckSearchItem from './deck-search-item.json';
import deckSearchPage1 from './deck-search-page-1.json';
import deckSearchPage2 from './deck-search-page-2.json';
import deckUpdateResult from './deck-update-result.json';
import deckViewer from './deck-viewer.json';
import deckOverview from './decks.json';
import hubs from './hubs.json';
import hubsFilteredByCommander from './hubs-filter-commander.json';
import hubsUnfiltered from './hubs-unfiltered.json';
import librarySearch from './library-search.json';
import likeCount from './like-count.json';
import notificationPage from './notification-page.json';
import notificationPreferences from './notification-preferences.json';
import packageList from './package-list.json';
import packages from './packages.json';
import personalSearch from './personal-search.json';
import preferredPrinting from './preferred-printing.json';
import preferredPrintings from './preferred-printings.json';
import recentTagsCards from './recent-tags-cards.json';
import recentTagsDeck from './recent-tags-deck.json';
import sets from './sets.json';
import leaSet from './set-lea.json';
import setsUpcoming from './sets-upcoming.json';
import tournamentDetail from './tournament-detail.json';
import tournaments from './tournaments.json';
import tradeBinderSearch from './trade-binder-search.json';
import tradeBinders from './trade-binders.json';
import userBlocked from './user-blocked.json';
import userDashboard from './user-dashboard.json';
import userFollow from './user-follow.json';
import userFollowers from './user-followers.json';
import userFollowing from './user-following.json';
import userFollows from './user-follows.json';
import userMuted from './user-muted.json';
import unreadCount from './unread-count.json';
import userProfile from './user-profile.json';
import userSearch from './user-search.json';
import userTop from './user-top.json';
import wishlist from './wishlist.json';

/** The first comment of the recorded deck comments page. */
const deckComment = deckComments.data[0] as (typeof deckComments.data)[number];
/** One pending co-author request, built on the recorded deck and author. */
const deckAuthorRequests = [{ deck: deckList, user: author }];
/** Plaintext body Moxfield returns for a deck export. */
const deckExportText = '1 Aang, at the Crossroads (TLA) 1\n\nDeck\n1 Island\n\nSideboard\n';
/** Plaintext body returned by the collection download endpoint. */
const collectionDownloadText = '1 Sol Ring (ecc) 57\n';
/** One trade binder, built on the first recorded binder of the list. */
const tradeBinder = tradeBinders[0] as (typeof tradeBinders)[number];

export {
	accountContext,
	anonymousStartup,
	author,
	bookmarks,
	cardById,
	cardBySet,
	cardCheapest,
	cardDetails,
	cardEditions,
	cardLookup,
	cardNamedFuzzy,
	cardPriceHistory,
	cardPrices,
	cardRulings,
	cardScan,
	cardSearch,
	cardTagNames,
	cardTagRenameResult,
	cardTags,
	cardTagsDeleted,
	cardsNamed,
	collectionDownloadText,
	collectionDownloadToken,
	collectionImport,
	collectionItem,
	collectionSearch,
	collectionSearchPublic,
	commentReplies,
	curatedDeckCreated,
	curatedDeckDecks,
	curatedDeckDetail,
	curatedDeckLists,
	curatedDeckViewer,
	curatedDecksByUser,
	commanderExtraTurns,
	commanderGameChangers,
	commanderMassLandDenial,
	deckAuthorRequests,
	deckBracket,
	deckBulkEdit,
	deckBulkEditResult,
	deckCardAdd,
	deckCardCheapest,
	deckCardEdition,
	deckCardFinish,
	deckCardMove,
	deckCardRemoval,
	deckCardUpdate,
	deckCloned,
	deckCommanders,
	deckComment,
	deckComments,
	deckCompanion,
	deckCreated,
	deckEdhrec,
	deckExportText,
	deckFilter,
	deckFolder,
	deckFolders,
	deckHistory,
	deckImported,
	deckList,
	deckOverview,
	deckPrimer,
	deckRemotePreview,
	deckSearchEmptyPage,
	deckSearchItem,
	deckSearchPage1,
	deckSearchPage2,
	deckUpdateResult,
	deckViewer,
	hubs,
	hubsFilteredByCommander,
	hubsUnfiltered,
	librarySearch,
	likeCount,
	notificationPage,
	notificationPreferences,
	packageList,
	packages,
	personalSearch,
	preferredPrinting,
	preferredPrintings,
	recentTagsCards,
	recentTagsDeck,
	leaSet,
	sets,
	setsUpcoming,
	tournamentDetail,
	tournaments,
	tradeBinder,
	tradeBinderSearch,
	tradeBinders,
	userBlocked,
	userDashboard,
	userFollow,
	userFollowers,
	userFollowing,
	userFollows,
	userMuted,
	unreadCount,
	userProfile,
	userSearch,
	userTop,
	wishlist,
};
