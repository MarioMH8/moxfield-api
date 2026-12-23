import { captureError, createApi, createStrictApi, DECK_REF, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { ZodError } from 'zod';

import type {
	BoardTypeType,
	ColorIdentityType,
	DeckSaveBoardsOptions,
	FinishType,
	VisibilityType,
} from '../moxfield-api';

interface InvalidCall {
	call: (api: ReturnType<typeof createStrictApi>) => Promise<unknown>;
	error: typeof RangeError | typeof TypeError | typeof ZodError;
	label: string;
}

const deck = DECK_REF;
const deckWithExtra = (options: Record<string, unknown>) => ({ ...deck, ...options });

const invalidCalls: InvalidCall[] = [
	// Cards
	{
		call: api => api.cards.bySet('mh1', { toString: () => '1' } as unknown as number),
		error: ZodError,
		label: 'cards.bySet rejects non number/string collector number',
	},
	{
		call: api => api.cards.cheapestPrintings([]),
		error: TypeError,
		label: 'cards.cheapestPrintings rejects empty list',
	},
	{
		call: api => api.cards.lookup({ extra: true, name: 'Sol Ring' } as never),
		error: ZodError,
		label: 'cards.lookup rejects unknown option',
	},
	{
		call: api => api.cards.named('Sol', { extra: true } as never),
		error: ZodError,
		label: 'cards.named rejects unknown option',
	},
	{
		call: api => api.cards.scan('Sol', { extra: true } as never),
		error: ZodError,
		label: 'cards.scan rejects unknown option',
	},
	{
		call: api => api.cards.search('sol ring', { extra: true } as never),
		error: ZodError,
		label: 'cards.search rejects unknown option',
	},
	{
		call: api => api.cards.search('sol ring', { pageNumber: 0 }),
		error: TypeError,
		label: 'cards.search preserves pageNumber TypeError',
	},
	{
		call: api => api.cardsNamed.findByName('Sol', 0),
		error: ZodError,
		label: 'cardsNamed.findByName validates count range',
	},
	{ call: api => api.cardsNamed.findByName(''), error: ZodError, label: 'cardsNamed.findByName rejects blank query' },
	// Comments
	{
		call: api => api.comments.delete('comment', { remove: 'yes' } as never),
		error: ZodError,
		label: 'comments.delete rejects non boolean remove',
	},
	{
		call: api => api.comments.edit('comment', ''),
		error: TypeError,
		label: 'comments.edit preserves blank text TypeError',
	},
	// Deck list
	{
		call: api => api.deckList.comments('deck', { extra: true } as never),
		error: ZodError,
		label: 'deckList.comments rejects unknown option',
	},
	{
		call: api => api.deckList.export('deck', 'png' as never),
		error: TypeError,
		label: 'deckList.export preserves format TypeError',
	},
	{ call: api => api.deckList.export('', 'full'), error: ZodError, label: 'deckList.export rejects blank idOrUrl' },
	{
		call: api => api.deckList.filter('deck', ''),
		error: TypeError,
		label: 'deckList.filter preserves blank query TypeError',
	},
	{ call: api => api.deckList.findById(''), error: ZodError, label: 'deckList.findById rejects blank id' },
	{
		call: api => api.deckList.history('deck', { boardFilter: 'bogus' as never }),
		error: ZodError,
		label: 'deckList.history rejects invalid board filter',
	},
	{ call: api => api.deckList.primer(''), error: ZodError, label: 'deckList.primer rejects blank idOrUrl' },
	{
		call: api => api.deckList.replies('comment', { extra: true } as never),
		error: ZodError,
		label: 'deckList.replies rejects unknown option',
	},
	// Deck search
	{
		call: api => api.deckSearch.search({ sort: 'oldest' as never }),
		error: ZodError,
		label: 'deckSearch.search rejects invalid sort',
	},
	{
		call: api => api.deckSearch.search({ extra: true } as never),
		error: ZodError,
		label: 'deckSearch.search rejects unknown option',
	},
	{
		call: api => api.deckSearch.searchTop({ limit: 0 }),
		error: ZodError,
		label: 'deckSearch.searchTop validates limit',
	},
	{
		call: api => api.deckSearch.searchTop({ limit: 10, pageSize: 0 }),
		error: TypeError,
		label: 'deckSearch.searchTop preserves pageSize TypeError',
	},
	// Decks - public and auth methods
	{
		call: api => api.decks.addCard(deck, 'bogus' as BoardTypeType, { cardId: 'card', quantity: 1 }),
		error: ZodError,
		label: 'decks.addCard rejects invalid board',
	},
	{
		call: api => api.decks.addCard(deckWithExtra({ extra: true }), 'mainboard', { cardId: 'card', quantity: 1 }),
		error: ZodError,
		label: 'decks.addCard rejects unknown deck field',
	},
	{
		call: api => api.decks.addComment('deck', 123 as never),
		error: TypeError,
		label: 'decks.addComment preserves text TypeError',
	},
	{
		call: api => api.decks.clone('deck', { extra: true, name: 'Clone' } as never),
		error: ZodError,
		label: 'decks.clone rejects unknown option',
	},
	{
		call: api =>
			api.decks.create({ extra: true, format: 'commander', name: 'Deck', visibility: 'private' } as never),
		error: ZodError,
		label: 'decks.create rejects unknown option',
	},
	{
		call: api => api.decks.create({ format: 'commander', name: 'Deck', visibility: 'hidden' as never }),
		error: ZodError,
		label: 'decks.create rejects invalid visibility',
	},
	{
		call: api => api.decks.createFolder(123 as never),
		error: TypeError,
		label: 'decks.createFolder preserves name TypeError',
	},
	{ call: api => api.decks.delete(''), error: TypeError, label: 'decks.delete preserves blank id TypeError' },
	{
		call: api => api.decks.deleteFolder(''),
		error: TypeError,
		label: 'decks.deleteFolder preserves blank id TypeError',
	},
	{
		call: api => api.decks.edhrec('deck', { extra: true } as never),
		error: ZodError,
		label: 'decks.edhrec rejects unknown option',
	},
	{
		call: api => api.decks.excludeColor(deckWithExtra({ extra: true }), 'unique'),
		error: ZodError,
		label: 'decks.excludeColor rejects unknown deck field',
	},
	{
		call: api => api.decks.folders({ extra: true } as never),
		error: ZodError,
		label: 'decks.folders rejects unknown option',
	},
	{
		call: api => api.decks.importFile('deck', 'not-a-file' as never, {}),
		error: TypeError,
		label: 'decks.importFile preserves non Blob TypeError',
	},
	{
		call: api => api.decks.importText('deck', '1 Sol Ring', { extra: true } as never),
		error: ZodError,
		label: 'decks.importText rejects unknown option',
	},
	{
		call: api => api.decks.includeColor(deck, ''),
		error: TypeError,
		label: 'decks.includeColor preserves blank id TypeError',
	},
	{ call: api => api.decks.like(''), error: TypeError, label: 'decks.like preserves blank publicId TypeError' },
	{
		call: api => api.decks.moveCard(deck, 'bogus' as BoardTypeType, 'card', 'mainboard', { quantity: 1 }),
		error: ZodError,
		label: 'decks.moveCard rejects invalid source board',
	},
	{ call: api => api.decks.pin(''), error: TypeError, label: 'decks.pin preserves blank id TypeError' },
	{
		call: api => api.decks.rejectAuthorRequest(''),
		error: TypeError,
		label: 'decks.rejectAuthorRequest preserves blank id TypeError',
	},
	{
		call: api => api.decks.remotePreview('', { extra: true } as never),
		error: TypeError,
		label: 'decks.remotePreview preserves blank URL TypeError',
	},
	{
		call: api => api.decks.remotePreview('https://example.com/deck', { extra: true } as never),
		error: ZodError,
		label: 'decks.remotePreview rejects unknown option',
	},
	{
		call: api => api.decks.removeAuthor(deck, ''),
		error: TypeError,
		label: 'decks.removeAuthor preserves blank username TypeError',
	},
	{
		call: api => api.decks.removeCard(deck, 'bogus' as BoardTypeType, 'card'),
		error: ZodError,
		label: 'decks.removeCard rejects invalid board',
	},
	{
		call: api => api.decks.reorderPins(['']),
		error: TypeError,
		label: 'decks.reorderPins preserves blank id TypeError',
	},
	{
		call: api => api.decks.requestAuthor(deck, ''),
		error: TypeError,
		label: 'decks.requestAuthor preserves blank username TypeError',
	},
	{
		call: api => api.decks.saveBoards(deck, { boards: { bogus: '' } } as unknown as DeckSaveBoardsOptions),
		error: ZodError,
		label: 'decks.saveBoards rejects unknown board',
	},
	{
		call: api => api.decks.saveBoards(deck, { boards: { mainboard: '' }, extra: true } as never),
		error: ZodError,
		label: 'decks.saveBoards rejects unknown option',
	},
	{
		call: api => api.decks.searchBookmarked({ extra: true } as never),
		error: ZodError,
		label: 'decks.searchBookmarked rejects unknown option',
	},
	{
		call: api => api.decks.searchFollowed({ extra: true } as never),
		error: ZodError,
		label: 'decks.searchFollowed rejects unknown option',
	},
	{
		call: api => api.decks.searchLiked({ extra: true } as never),
		error: ZodError,
		label: 'decks.searchLiked rejects unknown option',
	},
	{
		call: api => api.decks.searchPersonal({ extra: true } as never),
		error: ZodError,
		label: 'decks.searchPersonal rejects unknown option',
	},
	{
		call: api => api.decks.setBracket(deck, { extra: true, userBracket: 2 } as never),
		error: ZodError,
		label: 'decks.setBracket rejects unknown option',
	},
	{
		call: api => api.decks.setBracket(deck, { userBracket: 0 }),
		error: RangeError,
		label: 'decks.setBracket preserves bracket RangeError',
	},
	{
		call: api => api.decks.setBracket(deck, {}),
		error: TypeError,
		label: 'decks.setBracket preserves empty TypeError',
	},
	{
		call: api => api.decks.setCardTags(deck, 'card', ['']),
		error: TypeError,
		label: 'decks.setCardTags preserves blank tag TypeError',
	},
	{
		call: api => api.decks.setCardTags(deck, 'card', ['tag', '']),
		error: TypeError,
		label: 'decks.setCardTags preserves blank tag TypeError again',
	},
	{
		call: api => api.decks.setColorIdentityOverride(deck, 'card', ['X' as ColorIdentityType]),
		error: ZodError,
		label: 'decks.setColorIdentityOverride rejects invalid color',
	},
	{
		call: api => api.decks.setCommanders(deck, { extra: true } as never),
		error: TypeError,
		label: 'decks.setCommanders preserves empty TypeError',
	},
	{
		call: api => api.decks.setCommanders(deck, { commanderCardId: 'cmdr', extra: true } as never),
		error: ZodError,
		label: 'decks.setCommanders rejects unknown option',
	},
	{
		call: api => api.decks.setCompanion(deck, ''),
		error: TypeError,
		label: 'decks.setCompanion preserves blank cardId TypeError',
	},
	{
		call: api => api.decks.setEdition(deck, 'card', { extra: true, newEditionCardId: 'new' } as never),
		error: ZodError,
		label: 'decks.setEdition rejects unknown option',
	},
	{
		call: api => api.decks.setFinish(deck, 'card', 'matte' as FinishType),
		error: ZodError,
		label: 'decks.setFinish rejects invalid finish',
	},
	{
		call: api => api.decks.setPrimer(deck, 123 as never),
		error: TypeError,
		label: 'decks.setPrimer preserves non string TypeError',
	},
	{
		call: api => api.decks.setVisibility(deck, 'hidden' as VisibilityType),
		error: ZodError,
		label: 'decks.setVisibility rejects invalid visibility',
	},
	{
		call: api => api.decks.setViewSettings(deck, { collectionStyle: 'arena' } as never),
		error: TypeError,
		label: 'decks.setViewSettings preserves missing key TypeError',
	},
	{
		call: api =>
			api.decks.update(deck, {
				description: '',
				extra: true,
				format: 'modern',
				name: 'Deck',
				visibility: 'private',
			} as never),
		error: ZodError,
		label: 'decks.update rejects unknown option',
	},
	{
		call: api => api.decks.updateCard(deck, 'bogus' as BoardTypeType, 'card', { quantity: 1 }),
		error: ZodError,
		label: 'decks.updateCard rejects invalid board',
	},
	{
		call: api => api.decks.updateCard(deck, 'mainboard', 'card', { quantity: 0 }),
		error: RangeError,
		label: 'decks.updateCard preserves quantity RangeError',
	},
	{
		call: api => api.decks.updateFolder('', 'name'),
		error: TypeError,
		label: 'decks.updateFolder preserves blank id TypeError',
	},
	{
		call: api => api.decks.useCheapest(deck, { extra: true } as never),
		error: ZodError,
		label: 'decks.useCheapest rejects unknown option',
	},
	{
		call: api => api.decks.useCheapestCard(deck, 'card', { extra: true } as never),
		error: ZodError,
		label: 'decks.useCheapestCard rejects unknown option',
	},
	{ call: api => api.decks.unlike(''), error: TypeError, label: 'decks.unlike preserves blank publicId TypeError' },
	{ call: api => api.decks.viewer(''), error: TypeError, label: 'decks.viewer preserves blank publicId TypeError' },
	{
		call: api => api.decks.addDeckToFolder('', 'deck'),
		error: TypeError,
		label: 'decks.addDeckToFolder preserves blank folder TypeError',
	},
	{
		call: api => api.decks.allowEditing(deckWithExtra({ extra: true })),
		error: ZodError,
		label: 'decks.allowEditing rejects unknown deck field',
	},
	{ call: api => api.decks.bookmark(''), error: TypeError, label: 'decks.bookmark preserves blank id TypeError' },
	{ call: api => api.decks.bookmarks(''), error: TypeError, label: 'decks.bookmarks preserves blank id TypeError' },
	{
		call: api => api.decks.acceptAuthorRequest(''),
		error: TypeError,
		label: 'decks.acceptAuthorRequest preserves blank id TypeError',
	},
	{
		call: api => api.decks.resetMyViewSettings(deckWithExtra({ extra: true })),
		error: ZodError,
		label: 'decks.resetMyViewSettings rejects unknown deck field',
	},
	{
		call: api => api.decks.resetViewSettings(deckWithExtra({ extra: true })),
		error: ZodError,
		label: 'decks.resetViewSettings rejects unknown deck field',
	},
	{
		call: api => api.decks.setCmcOverride(deck, ''),
		error: TypeError,
		label: 'decks.setCmcOverride preserves blank cardId TypeError',
	},
	{
		call: api => api.decks.unsetManaCostOverride(deckWithExtra({ extra: true }), 'card'),
		error: ZodError,
		label: 'decks.unsetManaCostOverride rejects unknown deck field',
	},
	{
		call: api => api.decks.usePreferred(deckWithExtra({ extra: true })),
		error: ZodError,
		label: 'decks.usePreferred rejects unknown deck field',
	},
	{
		call: api => api.decks.setMyViewSettings(deck, { collectionStyle: 'arena' } as never),
		error: TypeError,
		label: 'decks.setMyViewSettings preserves missing key TypeError',
	},
	{
		call: api => api.decks.unsetCompanion(deckWithExtra({ extra: true })),
		error: ZodError,
		label: 'decks.unsetCompanion rejects unknown deck field',
	},
	{
		call: api => api.decks.removeDeckFromFolder('', 'deck'),
		error: TypeError,
		label: 'decks.removeDeckFromFolder preserves blank folder TypeError',
	},
	{
		call: api => api.decks.removeCard(deckWithExtra({ extra: true }), 'mainboard', 'card'),
		error: ZodError,
		label: 'decks.removeCard rejects unknown deck field',
	},
	{
		call: api => api.decks.setCommanders(deckWithExtra({ extra: true }), { commanderCardId: 'cmdr' }),
		error: ZodError,
		label: 'decks.setCommanders rejects unknown deck field',
	},
	{ call: api => api.decks.unpin(''), error: TypeError, label: 'decks.unpin preserves blank id TypeError' },
	{ call: api => api.decks.unbookmark(''), error: TypeError, label: 'decks.unbookmark preserves blank id TypeError' },
	{
		call: api => api.decks.setFinish(deckWithExtra({ extra: true }), 'card', 'foil'),
		error: ZodError,
		label: 'decks.setFinish rejects unknown deck field',
	},
	{
		call: api => api.decks.setEdition(deckWithExtra({ extra: true }), 'card', { newEditionCardId: 'new' }),
		error: ZodError,
		label: 'decks.setEdition rejects unknown deck field',
	},
	{
		call: api => api.decks.setVisibility(deckWithExtra({ extra: true }), 'private'),
		error: ZodError,
		label: 'decks.setVisibility rejects unknown deck field',
	},
	{
		call: api => api.decks.setPrimer(deckWithExtra({ extra: true }), 'primer'),
		error: ZodError,
		label: 'decks.setPrimer rejects unknown deck field',
	},
	{
		call: api => api.decks.setViewSettings(deckWithExtra({ extra: true }), { collectionStyle: 'arena' } as never),
		error: TypeError,
		label: 'decks.setViewSettings preserves missing key TypeError',
	},
	// Tags
	{
		call: api => api.tags.list({ extra: true } as never),
		error: ZodError,
		label: 'tags.list rejects unknown option',
	},
	{
		call: api => api.tags.update('tag', { extra: true, name: 'Tag' } as never),
		error: ZodError,
		label: 'tags.update rejects unknown option',
	},
	{
		call: api => api.tags.delete('tag', { extra: true } as never),
		error: ZodError,
		label: 'tags.delete rejects unknown option',
	},
	{
		call: api => api.tags.rename('', 'new'),
		error: TypeError,
		label: 'tags.rename preserves blank oldName TypeError',
	},
	{
		call: api => api.tags.recentCardTags({ extra: true } as never),
		error: ZodError,
		label: 'tags.recentCardTags rejects unknown option',
	},
	{
		call: api => api.tags.recentDeckTags('deck', { extra: true } as never),
		error: ZodError,
		label: 'tags.recentDeckTags rejects unknown option',
	},
	{ call: api => api.tags.deleteDeck(''), error: TypeError, label: 'tags.deleteDeck preserves blank id TypeError' },
	// Users / Hubs
	{
		call: api => api.users.findById(''),
		error: TypeError,
		label: 'users.findById preserves blank username TypeError',
	},
	{ call: api => api.users.search('ab'), error: TypeError, label: 'users.search preserves short filter TypeError' },
	{
		call: api => api.users.search('abc', { extra: true } as never),
		error: ZodError,
		label: 'users.search rejects unknown option',
	},
	{
		call: api => api.hubs.list({ extra: true } as never),
		error: ZodError,
		label: 'hubs.list rejects unknown option',
	},
	{
		call: api => api.hubs.list({ pageNumber: 0 }),
		error: TypeError,
		label: 'hubs.list preserves pageNumber TypeError',
	},
	{
		call: api => api.sets.get(' '),
		error: TypeError,
		label: 'sets.get preserves blank code TypeError',
	},
	{
		// eslint-disable-next-line unicorn/no-null -- optional fields reject explicit null in strict schemas
		call: api => api.cards.lookup({ name: 'Sol Ring', set: null } as never),
		error: ZodError,
		label: 'cards.lookup rejects null optional field',
	},
];

describe('strict input validation', () => {
	it('rejects invalid input before any request is sent', async () => {
		for (const { call, error, label } of invalidCalls) {
			const api = createStrictApi({ auth: TEST_AUTH });
			const before = requests.length;
			// eslint-disable-next-line no-await-in-loop -- each case inspects the shared request log sequentially
			const failure = await captureError(() => call(api));
			expect(failure, label).toBeInstanceOf(error);
			expect(requests.length, label).toBe(before);
		}
	});

	it('keeps the default entrypoint permissive and preserves its defensive errors', async () => {
		const api = createApi();
		const page = await api.hubs.list({ extra: true, filter: 'command' } as never);
		expect(page).toBeDefined();
		const failure = await captureError(() => api.hubs.list({ pageNumber: 0 }));
		expect(failure).toBeInstanceOf(TypeError);
	});
});
