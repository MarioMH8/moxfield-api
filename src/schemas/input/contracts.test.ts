import { describe, expect, it } from 'bun:test';
import { ZodError } from 'zod';

import INPUT_CONTRACTS from './contracts';

describe('input contracts', () => {
	it('registers a contract for every method with inputs', () => {
		const expected = [
			'cardsById',
			'cardsBySet',
			'cardsCheapestPrintings',
			'cardsDetails',
			'cardsEditions',
			'cardsLookup',
			'cardsNamedFindByName',
			'cardsNamedFuzzy',
			'cardsPrices',
			'cardsRulings',
			'cardsScan',
			'cardsSearch',
			'commentsDelete',
			'commentsEdit',
			'commentsLike',
			'commentsReply',
			'commentsUnlike',
			'deckListComments',
			'deckListExport',
			'deckListFilter',
			'deckListFindById',
			'deckListHistory',
			'deckListPrimer',
			'deckListReplies',
			'deckSearchSearch',
			'deckSearchSearchTop',
			'decksAcceptAuthorRequest',
			'decksAddCard',
			'decksAddComment',
			'decksAddDeckToFolder',
			'decksAllowEditing',
			'decksBookmark',
			'decksBookmarks',
			'decksBulkEdit',
			'decksClone',
			'decksCreate',
			'decksCreateFolder',
			'decksDelete',
			'decksDeleteFolder',
			'decksEdhrec',
			'decksExcludeColor',
			'decksFolders',
			'decksImportFile',
			'decksImportText',
			'decksIncludeColor',
			'decksLike',
			'decksMoveCard',
			'decksPin',
			'decksRejectAuthorRequest',
			'decksRemotePreview',
			'decksRemoveAuthor',
			'decksRemoveCard',
			'decksRemoveDeckFromFolder',
			'decksReorderPins',
			'decksRequestAuthor',
			'decksResetMyViewSettings',
			'decksResetViewSettings',
			'decksSaveBoards',
			'decksSearchBookmarked',
			'decksSearchFollowed',
			'decksSearchLiked',
			'decksSearchPersonal',
			'decksSetBracket',
			'decksSetCardTags',
			'decksSetCmcOverride',
			'decksSetColorIdentityOverride',
			'decksSetCommanders',
			'decksSetCompanion',
			'decksSetEdition',
			'decksSetFinish',
			'decksSetManaCostOverride',
			'decksSetMyViewSettings',
			'decksSetPrimaryTypeOverride',
			'decksSetPrimer',
			'decksSetViewSettings',
			'decksSetVisibility',
			'decksUnbookmark',
			'decksUnlike',
			'decksUnpin',
			'decksUnsetCmcOverride',
			'decksUnsetColorIdentityOverride',
			'decksUnsetCompanion',
			'decksUnsetManaCostOverride',
			'decksUnsetPrimaryTypeOverride',
			'decksUpdate',
			'decksUpdateCard',
			'decksUpdateFolder',
			'decksUseCheapest',
			'decksUseCheapestCard',
			'decksUsePreferred',
			'decksViewer',
			'hubsList',
			'tagsDelete',
			'tagsDeleteDeck',
			'tagsList',
			'tagsRecentCards',
			'tagsRecentDeck',
			'tagsRename',
			'tagsUpdate',
			'usersFindById',
			'usersSearch',
		];
		expect(Object.keys(INPUT_CONTRACTS).toSorted((left, right) => left.localeCompare(right))).toEqual(
			expected.toSorted((left, right) => left.localeCompare(right))
		);
	});

	it('rejects unknown fields, invalid enums and invalid file values', () => {
		expect(() => INPUT_CONTRACTS.hubsList.parse({ options: { extra: true } })).toThrow(ZodError);
		expect(() =>
			INPUT_CONTRACTS.decksSetFinish.parse({
				cardId: 'card',
				deck: { id: 'a', publicId: 'b', version: 0 },
				finish: 'matte',
			})
		).toThrow(ZodError);
		expect(() =>
			INPUT_CONTRACTS.decksImportFile.parse({ file: 'not-a-blob', internalId: 'deck', options: {} })
		).toThrow(ZodError);
	});
});
