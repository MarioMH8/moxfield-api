import { http, HttpResponse } from 'msw';

import API_BASE_URL from '../../src/api/base-url';
import accountContext from './account-context.json';
import bookmarks from './bookmarks.json';
import cardPrices from './card-prices.json';
import cardTagNames from './card-tag-names.json';
import cardTagRenameResult from './card-tag-rename-result.json';
import cardTags from './card-tags.json';
import cardTagsDeleted from './card-tags-deleted.json';
import commentReplies from './comment-replies.json';
import commanderExtraTurns from './commander-extra-turns.json';
import commanderGameChangers from './commander-game-changers.json';
import commanderMassLandDenial from './commander-mass-land-denial.json';
import author from './author.json';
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
import deckFilter from './deck-filter.json';
import deckEdhrec from './deck-edhrec.json';
import deckFolder from './deck-folder.json';
import deckFolders from './deck-folders.json';
import deckHistory from './deck-history.json';
import deckImported from './deck-imported.json';
import deckList from './deck.json';
import deckUpdateResult from './deck-update-result.json';
import deckOverview from './decks.json';
import deckPrimer from './deck-primer.json';
import deckRemotePreview from './deck-remote-preview.json';
import deckSearchEmptyPage from './deck-search-empty.json';
import deckSearchItem from './deck-search-item.json';
import deckSearchPage1 from './deck-search-page-1.json';
import deckSearchPage2 from './deck-search-page-2.json';
import deckViewer from './deck-viewer.json';
import hubs from './hubs.json';
import hubsFilteredByCommander from './hubs-filter-commander.json';
import hubsUnfiltered from './hubs-unfiltered.json';
import librarySearch from './library-search.json';
import likeCount from './like-count.json';
import personalSearch from './personal-search.json';
import recentTagsCards from './recent-tags-cards.json';
import recentTagsDeck from './recent-tags-deck.json';
import userProfile from './user-profile.json';
import userSearch from './user-search.json';
import userTop from './user-top.json';

/** The first comment of the recorded deck comments page. */
const deckComment = deckComments.data[0] as (typeof deckComments.data)[number];
/** One pending co-author request, built on the recorded deck and author. */
const deckAuthorRequests = [{ deck: deckList, user: author }];

/*
 * Every recorded Moxfield payload, plus the default MSW handlers built from
 * them. `test/setup.ts` installs `defaultHandlers` on the shared network
 * before the first test file is evaluated, so a test that only asserts what
 * the library sends needs no handler of its own: the default handler answers
 * the request (happy path) and appends it to `requests`.
 *
 * Tests override a handler with `network.use(...)` only for error responses
 * (`404`, `429`, `400`) or to serve a payload other than the recorded one.
 */

const BASE_URL = API_BASE_URL;

/** Plaintext body Moxfield returns for a deck export. */
const deckExportText = '1 Aang, at the Crossroads (TLA) 1\n\nDeck\n1 Island\n\nSideboard\n';

/** Requests answered by the default handlers, in call order. */
const requests: Request[] = [];

/** Last request the default handlers answered. */
function lastRequest(): Request {
	const request = requests.at(-1);
	if (request === undefined) {
		throw new TypeError('expected a recorded request');
	}

	return request;
}

/** Clears the request log. `test/setup.ts` calls it after every test. */
function resetRequests(): void {
	requests.length = 0;
}

function record(request: Request): void {
	requests.push(request);
}

function jsonResponse(body: unknown): Response {
	return Response.json(body);
}

function serve(url: string, body: unknown) {
	return http.get(url, ({ request }) => {
		record(request);

		return jsonResponse(body);
	});
}

function servePost(url: string, body: unknown) {
	return http.post(url, ({ request }) => {
		record(request);

		return jsonResponse(body);
	});
}

function servePut(url: string, body: unknown) {
	return http.put(url, ({ request }) => {
		record(request);

		return jsonResponse(body);
	});
}

function serveDelete(url: string, body: unknown) {
	return http.delete(url, ({ request }) => {
		record(request);

		return jsonResponse(body);
	});
}

/** An endpoint whose success carries no body. */
function serveEmptyPut(url: string) {
	return http.put(url, ({ request }) => {
		record(request);

		return new HttpResponse(undefined, { status: 204 });
	});
}

/** An endpoint whose success carries no body, like clearing a companion. */
function serveEmptyDelete(url: string) {
	return http.delete(url, ({ request }) => {
		record(request);

		return new HttpResponse(undefined, { status: 204 });
	});
}

/** An endpoint whose success carries no body, like a logout. */
function serveEmpty(url: string) {
	return http.post(url, ({ request }) => {
		record(request);

		return new HttpResponse(undefined, { status: 204 });
	});
}

function serveText(url: string, body: string) {
	return http.get(url, ({ request }) => {
		record(request);

		return new Response(body, {
			headers: { 'content-type': 'text/plain; charset=utf-8' },
			status: 200,
		});
	});
}

const defaultHandlers = [
	serveEmpty(`${BASE_URL}/v1/account/logout-everywhere`),
	serveEmpty(`${BASE_URL}/v2/account/logout`),
	servePost(`${BASE_URL}/v1/startup/authenticated`, accountContext),
	servePost(`${BASE_URL}/v3/decks`, deckCreated),
	serve(`${BASE_URL}/card-tags`, cardTags),
	servePut(`${BASE_URL}/card-tags/rename`, cardTagRenameResult),
	serveEmptyPut(`${BASE_URL}/card-tags/:tagId`),
	serveDelete(`${BASE_URL}/card-tags/:tagId`, cardTagsDeleted),
	serveEmptyDelete(`${BASE_URL}/card-tags/all`),
	serveEmptyDelete(`${BASE_URL}/card-tags`),
	serveEmptyDelete(`${BASE_URL}/decks/:deckId/card-tags`),
	serve(`${BASE_URL}/v1/cards/tags`, recentTagsCards),
	serve(`${BASE_URL}/v1/commander/extra-turns`, commanderExtraTurns),
	serve(`${BASE_URL}/v1/commander/game-changers`, commanderGameChangers),
	serve(`${BASE_URL}/v1/commander/mass-land-denial`, commanderMassLandDenial),
	serve(`${BASE_URL}/v1/comments/:commentId/replies`, commentReplies),
	serve(`${BASE_URL}/v1/deck-folders`, deckFolders),
	serveEmpty(`${BASE_URL}/decks/pins/:deckId`),
	serveEmptyDelete(`${BASE_URL}/decks/pins/:deckId`),
	serveEmptyPut(`${BASE_URL}/decks/pins/order`),
	serveEmpty(`${BASE_URL}/v1/deck-bookmarks/:deckId`),
	serveEmptyDelete(`${BASE_URL}/v1/deck-bookmarks/:deckId`),
	serveEmptyDelete(`${BASE_URL}/v1/decks/:deckId`),
	serveEmptyDelete(`${BASE_URL}/decks/deleted/:deckId`),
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
	serve(`${BASE_URL}/v1/users/:userName`, userProfile),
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
	serve(`${BASE_URL}/v2/users/top`, userTop),
	serve(`${BASE_URL}/v3/decks/all/:publicId`, deckList),
	serve(`${BASE_URL}/v3/decks`, deckOverview),
	servePost(`${BASE_URL}/v3/decks/:deckId/import`, deckImported),
	servePost(`${BASE_URL}/v3/decks/:deckId/import-file`, deckImported),
	serveText(`${BASE_URL}/v2/decks/all/:publicId/export`, deckExportText),
];

export {
	accountContext,
	author,
	bookmarks,
	cardPrices,
	cardTagNames,
	cardTagRenameResult,
	cardTags,
	cardTagsDeleted,
	commentReplies,
	commanderExtraTurns,
	commanderGameChangers,
	commanderMassLandDenial,
	defaultHandlers,
	deckBracket,
	deckBulkEdit,
	deckAuthorRequests,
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
	deckCompanion,
	deckComment,
	deckComments,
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
	lastRequest,
	librarySearch,
	likeCount,
	personalSearch,
	recentTagsCards,
	recentTagsDeck,
	requests,
	resetRequests,
	userProfile,
	userSearch,
	userTop,
};
