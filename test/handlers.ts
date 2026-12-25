import { http, HttpResponse } from 'msw';

import API_BASE_URL from '../src/api/base-url';
import {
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
	cardRulings,
	cardScan,
	cardSearch,
	cardsNamed,
	cardTagNames,
	cardTagRenameResult,
	cardTags,
	cardTagsDeleted,
	collectionDownloadText,
	collectionDownloadToken,
	collectionImport,
	collectionItem,
	collectionSearch,
	collectionSearchPublic,
	commanderExtraTurns,
	commanderGameChangers,
	commanderMassLandDenial,
	commentReplies,
	curatedDeckCreated,
	curatedDeckDecks,
	curatedDeckDetail,
	curatedDeckLists,
	curatedDecksByUser,
	curatedDeckViewer,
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
	deckUpdateResult,
	deckViewer,
	hubs,
	leaSet,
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
	sets,
	setsUpcoming,
	tournamentDetail,
	tournaments,
	tradeBinder,
	tradeBinders,
	tradeBinderSearch,
	unreadCount,
	userBlocked,
	userDashboard,
	userFollow,
	userFollowers,
	userFollowing,
	userFollows,
	userMuted,
	userProfile,
	userSearch,
	userTop,
	wishlist,
} from './fixtures';
import { recordRequest } from './support';

const BASE_URL = API_BASE_URL;

function jsonResponse(body: unknown): Response {
	return Response.json(body);
}

function serve(url: string, body: unknown) {
	return http.get(url, ({ request }) => {
		recordRequest(request);

		return jsonResponse(body);
	});
}

function servePost(url: string, body: unknown) {
	return http.post(url, ({ request }) => {
		recordRequest(request);

		return jsonResponse(body);
	});
}

function servePut(url: string, body: unknown) {
	return http.put(url, ({ request }) => {
		recordRequest(request);

		return jsonResponse(body);
	});
}

function serveDelete(url: string, body: unknown) {
	return http.delete(url, ({ request }) => {
		recordRequest(request);

		return jsonResponse(body);
	});
}

/**
 *An endpoint whose success carries no body.
 */
function serveEmptyPut(url: string) {
	return http.put(url, ({ request }) => {
		recordRequest(request);

		return new HttpResponse(undefined, { status: 204 });
	});
}

/**
 *An endpoint whose success carries no body, like clearing a companion.
 */
function serveEmptyDelete(url: string) {
	return http.delete(url, ({ request }) => {
		recordRequest(request);

		return new HttpResponse(undefined, { status: 204 });
	});
}

/**
 *An endpoint whose success carries no body, like a logout.
 */
function serveEmpty(url: string) {
	return http.post(url, ({ request }) => {
		recordRequest(request);

		return new HttpResponse(undefined, { status: 204 });
	});
}

function serveText(url: string, body: string) {
	return http.get(url, ({ request }) => {
		recordRequest(request);

		return new Response(body, {
			headers: { 'content-type': 'text/plain; charset=utf-8' },
			status: 200,
		});
	});
}

/*
 * Every recorded Moxfield payload, plus the default MSW handlers built from
 * them. `test/setup.ts` installs `defaultHandlers` on the shared network
 * before the first test file is evaluated, so a test that only asserts what
 * the library sends needs no handler of its own: the default handler answers
 * the request (happy path) and appends it to the shared `requests` log.
 *
 * Tests override a handler with `network.use(...)` only for error responses
 * (`404`, `429`, `400`) or to serve a payload other than the recorded one.
 */
const defaultHandlers = [
	serveEmpty(`${BASE_URL}/v1/account/logout-everywhere`),
	serveEmptyPut(`${BASE_URL}/v1/users/profile`),
	serveEmpty(`${BASE_URL}/v1/users/profile/image`),
	serveEmptyDelete(`${BASE_URL}/v1/users/profile/image`),
	serveEmpty(`${BASE_URL}/v1/users/profile/background-image`),
	serveEmpty(`${BASE_URL}/v1/users/date-of-birth`),
	serveEmptyPut(`${BASE_URL}/v1/users/collection-visibility`),
	serveEmptyPut(`${BASE_URL}/v1/users/content-preferences`),
	serveEmptyPut(`${BASE_URL}/v1/users/view-settings`),
	serveEmptyPut(`${BASE_URL}/v1/user-preferences`),
	serveEmptyDelete(`${BASE_URL}/v1/users/profile/background-image`),
	serveEmpty(`${BASE_URL}/v2/account/logout`),
	servePost(`${BASE_URL}/v1/startup/authenticated`, accountContext),
	serve(`${BASE_URL}/v1/startup/anonymous`, anonymousStartup),
	servePost(`${BASE_URL}/v3/decks`, deckCreated),
	serve(`${BASE_URL}/notifications`, notificationPage),
	serve(`${BASE_URL}/notifications/unread-count`, unreadCount),
	serveEmpty(`${BASE_URL}/notifications/mark-as-read/all`),
	serve(`${BASE_URL}/card-tags`, cardTags),
	servePut(`${BASE_URL}/card-tags/rename`, cardTagRenameResult),
	serveEmptyPut(`${BASE_URL}/card-tags/:tagId`),
	serveDelete(`${BASE_URL}/card-tags/:tagId`, cardTagsDeleted),
	serveEmptyDelete(`${BASE_URL}/card-tags/all`),
	serveEmptyDelete(`${BASE_URL}/card-tags`),
	serveEmptyDelete(`${BASE_URL}/decks/:deckId/card-tags`),
	serve(`${BASE_URL}/v1/cards/tags`, recentTagsCards),
	serve(`${BASE_URL}/v1/cards/cheapest-printings`, cardCheapest),
	serve(`${BASE_URL}/v1/cards/:id`, cardById),
	serve(`${BASE_URL}/v1/cards/:setCode/:collectorNumber`, cardBySet),
	serve(`${BASE_URL}/v1/card-scanning/lookup`, cardScan),
	serve(`${BASE_URL}/v2/cards/details/:id`, cardDetails),
	serve(`${BASE_URL}/v3/cards/editions/:uniqueCardId`, cardEditions),
	serve(`${BASE_URL}/v3/cards/rulings/:uniqueCardId`, cardRulings),
	serve(`${BASE_URL}/v2/cards/:id/prices`, cardPriceHistory),
	serve(`${BASE_URL}/v2/cards/lookup`, cardLookup),
	serve(`${BASE_URL}/v2/cards/named`, cardNamedFuzzy),
	serve(`${BASE_URL}/v2/cards/search`, cardSearch),
	serve(`${BASE_URL}/v3/cards/named`, cardsNamed),
	serve(`${BASE_URL}/v1/notifications/preferences`, notificationPreferences),
	serveEmptyPut(`${BASE_URL}/v1/notifications/preferences`),
	serve(`${BASE_URL}/v1/commander/extra-turns`, commanderExtraTurns),
	serve(`${BASE_URL}/v1/commander/game-changers`, commanderGameChangers),
	serve(`${BASE_URL}/v1/commander/mass-land-denial`, commanderMassLandDenial),
	servePost(`${BASE_URL}/v1/collections`, collectionItem),
	servePut(`${BASE_URL}/v1/collections/:id`, collectionItem),
	serveEmpty(`${BASE_URL}/v1/collections/bulk/move-to-trade-binder`),
	serveEmpty(`${BASE_URL}/v1/collections/bulk/remove`),
	serveEmpty(`${BASE_URL}/v1/collections/bulk/remove-from-trade-binder`),
	servePost(`${BASE_URL}/v1/account/token/download`, collectionDownloadToken),
	servePost(`${BASE_URL}/v1/collections/import-deck`, collectionImport),
	servePost(`${BASE_URL}/v1/collections/import-file`, collectionImport),
	servePost(`${BASE_URL}/v1/collections/import-profile`, collectionImport),
	serveEmptyDelete(`${BASE_URL}/v1/collections`),
	serveEmptyDelete(`${BASE_URL}/v1/collections/:id`),
	serve(`${BASE_URL}/v1/collections/search`, collectionSearch),
	serve(`${BASE_URL}/v1/collections/search/:publicId`, collectionSearchPublic),
	serve(`${BASE_URL}/v1/comments/:commentId/replies`, commentReplies),
	servePost(`${BASE_URL}/v1/curated-decks`, curatedDeckCreated),
	serve(`${BASE_URL}/v1/curated-decks`, curatedDeckLists),
	serve(`${BASE_URL}/v1/curated-decks/by-user/:userName/all`, curatedDecksByUser),
	serve(`${BASE_URL}/v1/curated-decks/:id/decks`, curatedDeckDecks),
	serve(`${BASE_URL}/v1/curated-decks/:id/viewer`, curatedDeckViewer),
	serveEmpty(`${BASE_URL}/v1/curated-decks/:id/decks`),
	serveEmptyDelete(`${BASE_URL}/v1/curated-decks/:id/decks/:deckId`),
	serveEmpty(`${BASE_URL}/v1/curated-decks/:id/like`),
	serveEmpty(`${BASE_URL}/v1/curated-decks/:id/unlike`),
	serveEmptyPut(`${BASE_URL}/v1/curated-decks/:id`),
	serveEmptyDelete(`${BASE_URL}/v1/curated-decks/:id`),
	serve(`${BASE_URL}/v1/curated-decks/:id`, curatedDeckDetail),
	serve(`${BASE_URL}/v1/deck-folders`, deckFolders),
	serveEmpty(`${BASE_URL}/decks/pins/:deckId`),
	serveEmptyDelete(`${BASE_URL}/decks/pins/:deckId`),
	serveEmptyPut(`${BASE_URL}/decks/pins/order`),
	serveEmpty(`${BASE_URL}/v1/deck-bookmarks/:deckId`),
	serveEmptyDelete(`${BASE_URL}/v1/deck-bookmarks/:deckId`),
	serveEmptyDelete(`${BASE_URL}/v1/decks/:deckId`),
	servePost(`${BASE_URL}/v1/deck-folders`, deckFolder),
	servePut(`${BASE_URL}/v1/deck-folders/:folderId`, deckFolder),
	serveEmptyDelete(`${BASE_URL}/v1/deck-folders/:folderId`),
	serveEmpty(`${BASE_URL}/v1/deck-folders/:folderId/decks/:deckId`),
	serveEmptyDelete(`${BASE_URL}/v1/deck-folders/:folderId/decks/:deckId`),
	serve(`${BASE_URL}/v1/decks/:deckId/primer`, deckPrimer),
	serveEmptyPut(`${BASE_URL}/v1/decks/:deckId/primer`),
	servePut(`${BASE_URL}/v1/decks/:deckId/bracket`, deckBracket),
	serve(`${BASE_URL}/v1/decks/:deckId/tags`, recentTagsDeck),
	servePut(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/tags`, cardTagNames),
	serve(`${BASE_URL}/v1/decks/all/:publicId/comments`, deckComments),
	servePost(`${BASE_URL}/v1/decks/all/:publicId/comments`, deckComment),
	serveEmptyPut(`${BASE_URL}/v1/comments/:commentId`),
	serveEmptyDelete(`${BASE_URL}/v1/comments/:commentId`),
	servePost(`${BASE_URL}/v1/comments/:commentId/replies`, deckComment),
	servePost(`${BASE_URL}/v1/comments/:commentId/like`, likeCount),
	servePost(`${BASE_URL}/v1/comments/:commentId/unlike`, likeCount),
	servePost(`${BASE_URL}/v1/decks/all/:publicId/like`, likeCount),
	servePost(`${BASE_URL}/v1/decks/all/:publicId/unlike`, likeCount),
	serve(`${BASE_URL}/v1/decks/bookmarked/search`, librarySearch),
	serve(`${BASE_URL}/v1/hubs`, hubs),
	serve(`${BASE_URL}/sets`, sets),
	serve(`${BASE_URL}/sets/upcoming`, setsUpcoming),
	serve(`${BASE_URL}/sets/:code`, leaSet),
	serve(`${BASE_URL}/v1/users/blocked`, userBlocked),
	serve(`${BASE_URL}/v1/users/follows`, userFollows),
	servePost(`${BASE_URL}/v1/users/follow/:userName`, userFollow),
	serveEmpty(`${BASE_URL}/v1/users/:userName/block`),
	serveEmpty(`${BASE_URL}/v1/users/:userName/mute`),
	serveEmptyDelete(`${BASE_URL}/v1/users/blocked/:id`),
	serveEmptyDelete(`${BASE_URL}/v1/users/muted/:userName`),
	serveEmpty(`${BASE_URL}/v1/users/unfollow/:userName`),
	serve(`${BASE_URL}/v1/users/:userName/followers`, userFollowers),
	serve(`${BASE_URL}/v1/users/:userName/following`, userFollowing),
	serve(`${BASE_URL}/v1/users/muted`, userMuted),
	serve(`${BASE_URL}/v1/users/:userName`, userProfile),
	serve(`${BASE_URL}/v2/dashboards/user`, userDashboard),
	servePost(`${BASE_URL}/v2/decks/:publicId/clone`, deckCloned),
	servePost(`${BASE_URL}/v2/decks/remote-preview`, deckRemotePreview),
	serve(`${BASE_URL}/v2/decks/author-requests`, deckAuthorRequests),
	serveEmpty(`${BASE_URL}/v2/decks/:deckId/authors/requests/accept`),
	serveEmpty(`${BASE_URL}/v2/decks/:deckId/authors/requests/reject`),
	servePost(`${BASE_URL}/v2/decks/:deckId/authors/:userName/request`, author),
	serveEmptyDelete(`${BASE_URL}/v2/decks/:deckId/authors/:userName`),
	serveEmpty(`${BASE_URL}/v2/decks/:deckId/authors-editing-opt-in`),
	serveEmptyPut(`${BASE_URL}/v2/decks/all/:deckId/view-settings`),
	serveEmptyDelete(`${BASE_URL}/v2/decks/all/:deckId/view-settings`),
	serveEmptyPut(`${BASE_URL}/v2/decks/:deckId/view-settings`),
	serveEmptyDelete(`${BASE_URL}/v2/decks/:deckId/view-settings`),
	serveEmptyPut(`${BASE_URL}/v2/decks/:deckId/visibility`),
	servePut(`${BASE_URL}/v2/decks/:deckId`, deckUpdateResult),
	servePut(`${BASE_URL}/v4/decks/:deckId/commanders`, deckCommanders),
	servePut(`${BASE_URL}/v2/decks/:deckId/cards/companions`, deckCompanion),
	serveEmptyDelete(`${BASE_URL}/v2/decks/:deckId/cards/companions`),
	servePost(`${BASE_URL}/v4/decks/:deckId/:board/cards/:cardId/move-to/:targetBoard`, deckCardMove),
	servePost(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/finish`, deckCardFinish),
	servePut(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/edition`, deckCardEdition),
	servePost(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/use-cheapest`, deckCardCheapest),
	serveEmpty(`${BASE_URL}/v3/decks/:deckId/use-cheapest`),
	serveEmpty(`${BASE_URL}/v3/decks/:deckId/use-preferred`),
	servePost(`${BASE_URL}/v2/decks/:deckId/edhrec/for-user`, deckEdhrec),
	servePost(`${BASE_URL}/v2/decks/:deckId/edhrec`, deckEdhrec),
	serveEmptyPut(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/color-id-override`),
	serveEmptyDelete(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/color-id-override`),
	serveEmpty(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/use-cmc-override`),
	serveEmptyDelete(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/use-cmc-override`),
	serveEmpty(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/use-mana-cost-override`),
	serveEmptyDelete(`${BASE_URL}/v2/decks/:deckId/cards/:cardId/use-mana-cost-override`),
	serveEmpty(`${BASE_URL}/v1/decks/:deckId/cards/:cardId/use-primary-type-override`),
	serveEmptyDelete(`${BASE_URL}/v1/decks/:deckId/cards/:cardId/use-primary-type-override`),
	serveEmpty(`${BASE_URL}/v1/decks/:deckId/colors/include/:uniqueCardId`),
	serveEmpty(`${BASE_URL}/v1/decks/:deckId/colors/exclude/:uniqueCardId`),
	servePut(`${BASE_URL}/v2/decks/:deckId/cards/:board/:cardId`, deckCardUpdate),
	serveDelete(`${BASE_URL}/v2/decks/:deckId/cards/:board/:cardId`, deckCardRemoval),
	servePost(`${BASE_URL}/v2/decks/:deckId/cards/:board`, deckCardAdd),
	serve(`${BASE_URL}/v2/decks/:publicId/bulk-edit`, deckBulkEdit),
	servePut(`${BASE_URL}/v3/decks/:publicId/bulk-edit`, deckBulkEditResult),
	serve(`${BASE_URL}/v2/decks/all/:internalId/bookmarks`, bookmarks),
	serve(`${BASE_URL}/v2/decks/all/:publicId/filter`, deckFilter),
	serve(`${BASE_URL}/v2/decks/all/:publicId/history`, deckHistory),
	serve(`${BASE_URL}/v2/decks/all/:publicId/viewer`, deckViewer),
	serve(`${BASE_URL}/v2/decks/followed/search`, librarySearch),
	serve(`${BASE_URL}/v2/decks/liked/search`, librarySearch),
	serve(`${BASE_URL}/v2/decks/personal/search`, personalSearch),
	serve(`${BASE_URL}/v2/decks/search`, deckSearchEmptyPage),
	serve(`${BASE_URL}/v2/decks/search-sfw`, deckSearchEmptyPage),
	serve(`${BASE_URL}/v2/users/search-sfw`, userSearch),
	serve(`${BASE_URL}/v1/packages`, packageList),
	serveEmpty(`${BASE_URL}/v2/packages`),
	serveEmpty(`${BASE_URL}/v2/packages/:publicId/apply-to/:deckPublicId`),
	serveEmpty(`${BASE_URL}/packages/pins/:packageId`),
	serveEmptyDelete(`${BASE_URL}/packages/pins/:packageId`),
	serveEmptyPut(`${BASE_URL}/packages/pins/order`),
	serve(`${BASE_URL}/v1/packages/search-sfw`, packages),
	serve(`${BASE_URL}/v1/packages/search`, packages),
	serve(`${BASE_URL}/v1/packages/liked/search`, packages),
	serve(`${BASE_URL}/v1/packages/followed/search`, packages),
	serve(`${BASE_URL}/v1/packages/bookmarked/search`, packages),
	serve(`${BASE_URL}/v1/packages/personal/search`, packages),
	serve(`${BASE_URL}/tournaments`, tournaments),
	serve(`${BASE_URL}/tournaments/:id`, tournamentDetail),
	serve(`${BASE_URL}/v2/users/top`, userTop),
	servePost(`${BASE_URL}/v1/trade-binders`, tradeBinder),
	servePut(`${BASE_URL}/v1/trade-binders/:id`, tradeBinder),
	serveEmptyDelete(`${BASE_URL}/v1/trade-binders/:id`),
	serve(`${BASE_URL}/v1/trade-binders`, tradeBinders),
	serve(`${BASE_URL}/v1/trade-binders/:publicId/search`, tradeBinderSearch),
	serve(`${BASE_URL}/v3/wishlist`, wishlist),
	serve(`${BASE_URL}/preferred-printings`, preferredPrintings),
	serveEmptyDelete(`${BASE_URL}/preferred-printings`),
	serveEmptyPut(`${BASE_URL}/preferred-printings/:uniqueCardId`),
	serveEmptyDelete(`${BASE_URL}/preferred-printings/:uniqueCardId`),
	serve(`${BASE_URL}/preferred-printings/:uniqueCardId`, preferredPrinting),
	serveEmpty(`${BASE_URL}/preferred-printings/import-from-collection`),
	serve(`${BASE_URL}/v3/decks/all/:publicId`, deckList),
	serve(`${BASE_URL}/v3/decks`, deckOverview),
	servePost(`${BASE_URL}/v3/decks/:deckId/import`, deckImported),
	servePost(`${BASE_URL}/v3/decks/:deckId/import-file`, deckImported),
	serveText('https://api.moxfield.com/v1/collections/download', collectionDownloadText),
	serveText(`${BASE_URL}/v2/decks/all/:publicId/export`, deckExportText),
];

export default defaultHandlers;
