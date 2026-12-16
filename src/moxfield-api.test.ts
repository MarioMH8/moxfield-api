import { describe, expect, it } from 'bun:test';

import type {
	CardTagsOptions,
	CommentDeleteOptions,
	DeckBracketOptions,
	DeckCardAddOptions,
	DeckCardEditionOptions,
	DeckCardMoveOptions,
	DeckCardPrintingData,
	DeckCardUpdateOptions,
	DeckCheapestOptions,
	DeckCloneOptions,
	DeckCommandersOptions,
	DeckCreateOptions,
	DeckEdhrecOptions,
	DeckFoldersOptions,
	DeckHistoryOptions,
	DeckImportOptions,
	DeckReference,
	DeckRemotePreviewOptions,
	DeckSaveBoardsOptions,
	DeckSearchOptions,
	DeckUpdateOptions,
	DeckViewSettingsOptions,
	HubListOptions,
	LibrarySearchOptions,
	MoxfieldApiOptions,
	PaginationOptions,
	UserSearchOptions,
} from './moxfield-api';
import type {
	CardTagsOptions as StrictCardTagsOptions,
	CommentDeleteOptions as StrictCommentDeleteOptions,
	DeckBracketOptions as StrictDeckBracketOptions,
	DeckCardAddOptions as StrictDeckCardAddOptions,
	DeckCardEditionOptions as StrictDeckCardEditionOptions,
	DeckCardMoveOptions as StrictDeckCardMoveOptions,
	DeckCardPrintingData as StrictDeckCardPrintingData,
	DeckCardUpdateOptions as StrictDeckCardUpdateOptions,
	DeckCheapestOptions as StrictDeckCheapestOptions,
	DeckCloneOptions as StrictDeckCloneOptions,
	DeckCommandersOptions as StrictDeckCommandersOptions,
	DeckCreateOptions as StrictDeckCreateOptions,
	DeckEdhrecOptions as StrictDeckEdhrecOptions,
	DeckFoldersOptions as StrictDeckFoldersOptions,
	DeckHistoryOptions as StrictDeckHistoryOptions,
	DeckImportOptions as StrictDeckImportOptions,
	DeckReference as StrictDeckReference,
	DeckRemotePreviewOptions as StrictDeckRemotePreviewOptions,
	DeckSaveBoardsOptions as StrictDeckSaveBoardsOptions,
	DeckSearchOptions as StrictDeckSearchOptions,
	DeckUpdateOptions as StrictDeckUpdateOptions,
	DeckViewSettingsOptions as StrictDeckViewSettingsOptions,
	HubListOptions as StrictHubListOptions,
	LibrarySearchOptions as StrictLibrarySearchOptions,
	MoxfieldApiOptions as StrictMoxfieldApiOptions,
	PaginationOptions as StrictPaginationOptions,
	UserSearchOptions as StrictUserSearchOptions,
} from './moxfield-api.strict';

describe('public entrypoint types', () => {
	it('exports every API option type from both entrypoints', () => {
		const reference: DeckReference = { id: 'GoaeQ', publicId: 'deck-01', version: 0 };
		const strictReference: StrictDeckReference = reference;
		const cardAddOptions: DeckCardAddOptions = { cardId: 'LGNXZ', quantity: 1 };
		const strictAddOptions: StrictDeckCardAddOptions = cardAddOptions;
		const updateOptions: DeckCardUpdateOptions = { quantity: 1 };
		const strictUpdateOptions: StrictDeckCardUpdateOptions = updateOptions;
		const printing: DeckCardPrintingData = {
			finish: 'nonFoil',
			id: 'LGNXZ',
			isAlter: false,
			isProxy: false,
			lang: 'en',
			quantity: 1,
		};
		const strictPrinting: StrictDeckCardPrintingData = printing;
		const moveOptions: DeckCardMoveOptions = { quantity: 1 };
		const strictMoveOptions: StrictDeckCardMoveOptions = moveOptions;
		const editionOptions: DeckCardEditionOptions = { newEditionCardId: 'Y8PPa' };
		const strictEditionOptions: StrictDeckCardEditionOptions = editionOptions;
		const cheapestOptions: DeckCheapestOptions = { pricingProvider: 'cardkingdom' };
		const strictCheapestOptions: StrictDeckCheapestOptions = cheapestOptions;
		const commandersOptions: DeckCommandersOptions = { commanderCardId: 'L39zN' };
		const strictCommandersOptions: StrictDeckCommandersOptions = commandersOptions;
		const edhrecOptions: DeckEdhrecOptions = { excludeLands: true };
		const strictEdhrecOptions: StrictDeckEdhrecOptions = edhrecOptions;
		const deckCreateOptions: DeckCreateOptions = {
			format: 'commander',
			name: 'Deck',
			visibility: 'private',
		};
		const strictCreateOptions: StrictDeckCreateOptions = deckCreateOptions;
		const cloneOptions: DeckCloneOptions = { name: 'Clone' };
		const strictCloneOptions: StrictDeckCloneOptions = cloneOptions;
		const importOptions: DeckImportOptions = { replaceAll: true };
		const strictImportOptions: StrictDeckImportOptions = importOptions;
		const foldersOptions: DeckFoldersOptions = { filter: 'Commander' };
		const strictFoldersOptions: StrictDeckFoldersOptions = foldersOptions;
		const previewOptions: DeckRemotePreviewOptions = { pricingProvider: 'cardkingdom' };
		const strictPreviewOptions: StrictDeckRemotePreviewOptions = previewOptions;
		const saveBoardsOptions: DeckSaveBoardsOptions = { boards: { mainboard: '' } };
		const strictSaveBoardsOptions: StrictDeckSaveBoardsOptions = saveBoardsOptions;
		const updateDeckOptions: DeckUpdateOptions = {
			description: '',
			format: 'commander',
			name: 'Deck',
			visibility: 'private',
		};
		const strictUpdateDeckOptions: StrictDeckUpdateOptions = updateDeckOptions;
		const viewOptions: DeckViewSettingsOptions = {
			collectionStyle: 'arena',
			foilMode: 'animated',
			groupBy: 'type',
			ignoreAuthorOverrides: false,
			sortBy: 'name',
			useMana: true,
			usePrice: false,
			useSet: false,
			viewMode: 'table',
		};
		const strictViewOptions: StrictDeckViewSettingsOptions = viewOptions;
		const bracketOptions: DeckBracketOptions = { userBracket: 2 };
		const strictBracketOptions: StrictDeckBracketOptions = bracketOptions;
		const libraryOptions: LibrarySearchOptions = { pageSize: 10 };
		const strictLibraryOptions: StrictLibrarySearchOptions = libraryOptions;
		const apiOptions: MoxfieldApiOptions = { auth: { accessToken: 'token', userId: 'APbWA' } };
		const strictApiOptions: StrictMoxfieldApiOptions = apiOptions;
		const pagination: PaginationOptions = { pageNumber: 1 };
		const strictPagination: StrictPaginationOptions = pagination;
		const tagOptions: CardTagsOptions = { deckId: 'GoaeQ' };
		const strictTagOptions: StrictCardTagsOptions = tagOptions;
		const commentOptions: CommentDeleteOptions = { remove: true };
		const strictCommentOptions: StrictCommentDeleteOptions = commentOptions;
		const historyOptions: DeckHistoryOptions = { boardFilter: 'mainboard' };
		const strictHistoryOptions: StrictDeckHistoryOptions = historyOptions;
		const searchOptions: DeckSearchOptions = { pageSize: 1 };
		const strictSearchOptions: StrictDeckSearchOptions = searchOptions;
		const hubOptions: HubListOptions = { filter: 'commander' };
		const strictHubOptions: StrictHubListOptions = hubOptions;
		const userOptions: UserSearchOptions = { pageSize: 1 };
		const strictUserOptions: StrictUserSearchOptions = userOptions;

		expect([
			strictReference,
			strictAddOptions,
			strictUpdateOptions,
			strictPrinting,
			strictMoveOptions,
			strictEditionOptions,
			strictCheapestOptions,
			strictCommandersOptions,
			strictEdhrecOptions,
			strictCreateOptions,
			strictCloneOptions,
			strictImportOptions,
			strictFoldersOptions,
			strictPreviewOptions,
			strictSaveBoardsOptions,
			strictUpdateDeckOptions,
			strictViewOptions,
			strictBracketOptions,
			strictLibraryOptions,
			strictApiOptions,
			strictPagination,
			strictTagOptions,
			strictCommentOptions,
			strictHistoryOptions,
			strictSearchOptions,
			strictHubOptions,
			strictUserOptions,
		]).toHaveLength(27);
	});
});
