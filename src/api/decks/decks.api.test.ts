import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import {
	bookmarks,
	deckBulkEdit,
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
	deckCreated,
	deckEdhrec,
	deckFolders,
	deckImported,
	deckOverview,
	deckRemotePreview,
	deckViewer,
	librarySearch,
	personalSearch,
	requests,
} from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import type {
	BoardCardType,
	CardType,
	DeckCardEditionResultType,
	DeckCardFinishResultType,
	DeckCardMoveType,
	DeckCardMutationType,
	DeckCardRemovalType,
	DeckCardUpdateResultType,
	DeckCloneResultType,
	DeckCreateType,
	DeckEdhrecType,
	DeckFolderListType,
	DeckOverviewType,
} from '../../schema';
import {
	BoardCardSchema,
	BookmarkSchema,
	BookmarksSchema,
	CardSchema,
	DeckBulkEditSchema,
	DeckCardEditionResultSchema,
	DeckCardFinishResultSchema,
	DeckCardMoveSchema,
	DeckCardMutationSchema,
	DeckCardRemovalSchema,
	DeckCardUpdateResultSchema,
	DeckCloneResultSchema,
	DeckCommandersSchema,
	DeckCreateSchema,
	DeckEdhrecSchema,
	DeckFolderListSchema,
	DeckFolderSchema,
	DeckImportSchema,
	DeckOverviewSchema,
	DeckRemotePreviewSchema,
	DeckSearchSchema,
	DeckSummarySchema,
	DeckViewerSchema,
	PersonalDeckSearchSchema,
} from '../../schema';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const DECKS_URL = `${BASE}/v3/decks`;
const FOLDERS_URL = `${BASE}/v1/deck-folders`;
const BOOKMARKS_URL = `${BASE}/v2/decks/all/deck-01/bookmarks`;
const VIEWER_URL = `${BASE}/v2/decks/all/deck-01-public/viewer`;
const BULK_EDIT_URL = `${BASE}/v2/decks/deck-01-public/bulk-edit`;
const LIBRARY_SEARCHES = {
	bookmarked: `${BASE}/v1/decks/bookmarked/search`,
	followed: `${BASE}/v2/decks/followed/search`,
	liked: `${BASE}/v2/decks/liked/search`,
	personal: `${BASE}/v2/decks/personal/search`,
} as const;

const api = new DecksApi(new JsonReader());

const authenticator: RequestAuthenticator = {
	canRefresh: false,
	headers: () => Promise.resolve({ authorization: 'Bearer token', 'x-session-user': 'APbWA' }),
	refresh: () => Promise.resolve(),
};

function requestedUrl(index: number): URL {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

function without(value: Record<string, unknown> | undefined, key: string): Record<string, unknown> {
	if (value === undefined) {
		throw new TypeError(`expected an object with a ${key} property`);
	}

	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

function first<T>(values: T[]): T {
	const value = values.at(0);
	if (value === undefined) {
		throw new TypeError('expected a fixture value');
	}

	return value;
}

describe('DecksApi.list', () => {
	it('requests the signed-in deck library and parses every deck', async () => {
		const overview: DeckOverviewType = await api.list();

		expect(requests).toHaveLength(1);
		expect(requestedUrl(0).href).toBe(DECKS_URL);
		expect(overview.decks).toHaveLength(5);
		expect(overview.pinnedDeckIds).toEqual(['deck-01', 'deck-05', 'deck-02']);
		expect(overview.pinnedDeckIds.every(id => overview.decks.some(deck => deck.id === id))).toBe(true);

		const pinnedDeck = first(overview.decks);
		expect(pinnedDeck.name).toBe('Deck 01');
		expect(pinnedDeck.visibility).toBe('unlisted');
		expect(pinnedDeck.folder).toBeUndefined();
		expect(pinnedDeck.isPinned).toBe(true);
		expect(pinnedDeck.createdAtUtc).toBeInstanceOf(Date);
		expect(pinnedDeck.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('keeps the folder of a deck that lives in one', async () => {
		const overview = await api.list();

		const folderedDeck = overview.decks.find(deck => deck.id === 'deck-03');
		expect(folderedDeck?.folder).toEqual({ id: 'folder-01', name: 'Commander' });
		expect(folderedDeck?.isPinned).toBe(false);

		const nestedDeck = overview.decks.find(deck => deck.id === 'deck-04');
		expect(nestedDeck?.folder).toEqual({ id: 'folder-02', name: 'Commander/Precons' });
	});

	it('keeps private and unlisted decks, which an anonymous request cannot see', async () => {
		const overview = await api.list();

		expect(overview.decks.some(deck => deck.visibility === 'private')).toBe(true);
		expect(overview.decks.some(deck => deck.visibility === 'unlisted')).toBe(true);
	});

	it('attaches the session headers', async () => {
		const authenticated = new DecksApi(new JsonReader(fetch, authenticator));

		await authenticated.list();

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		network.use(http.get(DECKS_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.list());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('DecksApi.create', () => {
	const CREATE_URL = `${BASE}/v3/decks`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('creates the deck with the full payload and parses the answer', async () => {
		const created: DeckCreateType = await authenticated.create({
			commanderCardId: 'L39zN',
			commanderSignatureSpellCardId: 'spell-01',
			deckFolderId: 'folder-01',
			format: 'commander',
			importText: '1 Sol Ring',
			mainboard: '1 Sol Ring',
			maybeboard: '1 Ponder',
			name: '  Deck 06  ',
			partnerCardId: 'partner-01',
			partnerSignatureSpellCardId: 'spell-02',
			pricingProvider: 'cardkingdom',
			setId: 'set-01',
			sideboard: '1 Negate',
			usePrefPrintings: true,
			visibility: 'private',
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(requestedUrl(0).href).toBe(CREATE_URL);
		expect(await requests.at(0)?.json()).toEqual({
			commanderCardId: 'L39zN',
			commanderSignatureSpellCardId: 'spell-01',
			deckFolderId: 'folder-01',
			format: 'commander',
			importText: '1 Sol Ring',
			mainboard: '1 Sol Ring',
			maybeboard: '1 Ponder',
			name: 'Deck 06',
			partnerCardId: 'partner-01',
			partnerSignatureSpellCardId: 'spell-02',
			pricingProvider: 'cardkingdom',
			setId: 'set-01',
			sideboard: '1 Negate',
			usePrefPrintings: true,
			visibility: 'private',
		});

		expect(created.publicId).toBe('deck-06-public');
		expect(created.totalImportedCount).toBe(4);
		expect(created.errors).toEqual([]);
		expect(created.boardSummary.boardCounts.mainboard).toBe(3);
		expect(created.deck?.publicId).toBe('deck-06-public');
	});

	it('leaves undefined optional fields out of the payload', async () => {
		await authenticated.create({ format: 'modern', name: 'Deck 07', visibility: 'unlisted' });

		expect(await requests.at(0)?.json()).toEqual({
			format: 'modern',
			name: 'Deck 07',
			visibility: 'unlisted',
		});
	});

	it('rejects an empty required field before sending the request', async () => {
		const nameError = await captureError(() =>
			authenticated.create({ format: 'commander', name: ' '.repeat(2), visibility: 'private' })
		);
		expect(nameError).toBeInstanceOf(TypeError);
		expect((nameError as TypeError).message).toBe('name must not be empty');

		const formatError = await captureError(() =>
			authenticated.create({ format: '', name: 'Deck 07', visibility: 'private' })
		);
		expect(formatError).toBeInstanceOf(TypeError);
		expect((formatError as TypeError).message).toBe('format must not be empty');

		expect(requests).toHaveLength(0);
	});

	it('attaches the session headers', async () => {
		await authenticated.create({ format: 'commander', name: 'Deck 06', visibility: 'private' });

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() =>
			api.create({ format: 'commander', name: 'Deck 06', visibility: 'private' })
		);

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.create() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const created = await strict.create({ format: 'commander', name: 'Deck 06', visibility: 'private' });

		expect(created.publicId).toBe('deck-06-public');
		expect(created.isSuccessful).toBe(true);
	});
});

describe('DecksApi.clone', () => {
	const CLONE_URL = `${BASE}/v2/decks/deck-01-public/clone`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('clones the deck and parses the new deck ids', async () => {
		const clone: DeckCloneResultType = await authenticated.clone('deck-01-public', {
			includePrimer: true,
			includeTags: true,
			name: '  Clone of Deck 01  ',
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(requestedUrl(0).href).toBe(CLONE_URL);
		expect(await requests.at(0)?.json()).toEqual({
			includePrimer: true,
			includeTags: true,
			name: 'Clone of Deck 01',
		});
		expect(clone.id).toBe('deck-07');
		expect(clone.publicId).toBe('deck-07-public');
	});

	it('defaults the primer and tags flags to false', async () => {
		await authenticated.clone('deck-01-public', { name: 'Clone' });

		expect(await requests.at(0)?.json()).toEqual({
			includePrimer: false,
			includeTags: false,
			name: 'Clone',
		});
	});

	it('trims and encodes the public id', async () => {
		await authenticated.clone('  deck 01  ', { name: 'Clone' });

		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/deck%2001/clone`);
	});

	it('rejects an empty name before sending the request', async () => {
		const error = await captureError(() => authenticated.clone('deck-01-public', { name: ' ' }));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('name must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.clone('deck-01-public', { name: 'Clone' }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.clone() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const clone = await strict.clone('deck-01-public', { name: 'Clone' });

		expect(clone.publicId).toBe('deck-07-public');
	});
});

describe('DecksApi.remotePreview', () => {
	const PREVIEW_URL = `${BASE}/v2/decks/remote-preview`;
	const REMOTE_URL = 'https://archidekt.com/decks/1';

	it('previews a remote deck without a session', async () => {
		const preview = await api.remotePreview(REMOTE_URL);

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.has('authorization')).toBe(false);
		expect(requestedUrl(0).href).toBe(PREVIEW_URL);
		expect(await requests.at(0)?.json()).toEqual({ remoteUrl: REMOTE_URL });
		expect(preview.name).toBe('Fun With Fungus');
		expect(preview.format).toBe('commander');
		expect(preview.commander?.cardId).toBe('L39zN');
		expect(preview.provider.provider).toBe('archidekt');
		expect(preview.errors).toEqual([]);
	});

	it('sends the pricing provider when it is given', async () => {
		await api.remotePreview(REMOTE_URL, { pricingProvider: '  cardkingdom  ' });

		expect(await requests.at(0)?.json()).toEqual({
			pricingProvider: 'cardkingdom',
			remoteUrl: REMOTE_URL,
		});
	});

	it('rejects an empty remote url before sending the request', async () => {
		const error = await captureError(() => api.remotePreview(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('remoteUrl must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const preview = await strict.remotePreview(REMOTE_URL);

		expect(preview.provider.siteName).toBe('Archidekt');
		expect(preview.mainboard).toContain('1 Contagion Clasp');
	});
});

describe('DecksApi.importText', () => {
	const IMPORT_URL = `${BASE}/v3/decks/deck-01/import`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('imports the text and parses the deck after the import', async () => {
		const imported = await authenticated.importText('deck-01', '1 Sol Ring\n1 Island');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(requestedUrl(0).href).toBe(IMPORT_URL);
		expect(await requests.at(0)?.json()).toEqual({
			importText: '1 Sol Ring\n1 Island',
			replaceAll: false,
			usePrefPrintings: true,
		});
		expect(imported.isSuccessful).toBe(true);
		expect(imported.deck.publicId).toBe('deck-08-public');
	});

	it('sends the import options', async () => {
		await authenticated.importText('deck-01', '1 Sol Ring', {
			pricingProvider: '  cardkingdom  ',
			replaceAll: true,
			usePrefPrintings: false,
		});

		expect(await requests.at(0)?.json()).toEqual({
			importText: '1 Sol Ring',
			pricingProvider: 'cardkingdom',
			replaceAll: true,
			usePrefPrintings: false,
		});
	});

	it('rejects empty text before sending the request', async () => {
		const error = await captureError(() => authenticated.importText('deck-01', '  '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('importText must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.importText('deck-01', '1 Sol Ring'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.importText() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const imported = await strict.importText('deck-01', '1 Sol Ring');

		expect(imported.deck.publicId).toBe('deck-08-public');
	});
});

describe('DecksApi.importFile', () => {
	const file = new Blob(['1 Sol Ring\n'], { type: 'text/plain' });
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('sends the file as multipart and parses the deck after the import', async () => {
		const imported = await authenticated.importFile('deck-01', file);

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.get('content-type')?.startsWith('multipart/form-data; boundary=')).toBe(true);
		expect(requestedUrl(0).href).toBe(`${BASE}/v3/decks/deck-01/import-file?usePrefPrintings=true`);

		const body = await requests.at(0)?.formData();
		const uploaded = body?.get('file');
		expect(uploaded).toBeInstanceOf(Blob);
		expect((uploaded as File).name).toBe('deck.txt');
		expect(await (uploaded as Blob).text()).toBe('1 Sol Ring\n');
		expect(imported.isSuccessful).toBe(true);
	});

	it('keeps the filename of an uploaded file', async () => {
		await authenticated.importFile('deck-01', new File(['1 Sol Ring\n'], 'my deck.txt', { type: 'text/plain' }));

		const body = await requests.at(0)?.formData();
		expect((body?.get('file') as File).name).toBe('my deck.txt');
	});

	it('sends the import options as query parameters', async () => {
		await authenticated.importFile('deck-01', file, {
			pricingProvider: 'cardkingdom',
			replaceAll: true,
			usePrefPrintings: false,
		});

		expect(requestedUrl(0).search).toBe('?pricingProvider=cardkingdom&replaceAll=true&usePrefPrintings=false');
	});

	it('rejects an empty internal id before sending the request', async () => {
		const error = await captureError(() => authenticated.importFile(' ', file));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('internalId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.importFile('deck-01', file));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.importFile() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const imported = await strict.importFile('deck-01', file);

		expect(imported.deck.publicId).toBe('deck-08-public');
	});
});

describe('deck import schemas', () => {
	it('parses the recorded import answer', () => {
		const result = DeckImportSchema.safeParse(deckImported);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.deck.publicId).toBe('deck-08-public');
		}
	});

	it('rejects an import answer without its deck', () => {
		expect(DeckImportSchema.safeParse(without(deckImported, 'deck')).success).toBe(false);
	});

	it('reports the imported count, errors and board summary', () => {
		const result = DeckImportSchema.safeParse(deckImported);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.boardSummary.boardCounts.sideboard).toBe(1);
			expect(result.data.errors).toEqual([]);
			expect(result.data.totalImportedCount).toBe(4);
		}
	});
});

describe('DecksApi.folders', () => {
	it('requests the deck folders and parses the page', async () => {
		const page: DeckFolderListType = await api.folders();

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(FOLDERS_URL);
		expect(page.totalResults).toBe(3);
		expect(page.data.map(folder => folder.name)).toEqual(['Commander', 'Commander/Precons', 'Modern']);

		const nested = page.data.find(folder => folder.name === 'Commander/Precons');
		expect(nested?.createdAtUtc).toBeInstanceOf(Date);
		expect(nested?.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('sends the filter and the pagination parameters', async () => {
		await api.folders({ filter: '  Commander  ', pageNumber: 2, pageSize: 5 });

		const url = requestedUrl(0);
		expect(url.href).toBe(`${FOLDERS_URL}?filter=Commander&pageNumber=2&pageSize=5`);
	});

	it('does not send a blank filter', async () => {
		await api.folders({ filter: ' '.repeat(3) });

		expect(requestedUrl(0).href).toBe(FOLDERS_URL);
	});

	it('rejects an invalid page before sending the request', async () => {
		const pageError = await captureError(() => api.folders({ pageNumber: 0 }));
		expect(pageError).toBeInstanceOf(TypeError);
		expect((pageError as TypeError).message).toBe('pageNumber must be a positive integer');

		const sizeError = await captureError(() => api.folders({ pageSize: 101 }));
		expect(sizeError).toBeInstanceOf(TypeError);
		expect((sizeError as TypeError).message).toBe('pageSize must be an integer between 1 and 100');

		expect(requests).toHaveLength(0);
	});

	it('attaches the session headers', async () => {
		const authenticated = new DecksApi(new JsonReader(fetch, authenticator));

		await authenticated.folders();

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		network.use(http.get(FOLDERS_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.folders());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator));

		const page = await strict.folders({ filter: 'Commander' });

		expect(page.data).toHaveLength(3);
		expect(page.data.at(0)?.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});
});

describe('DecksApi.bookmarks', () => {
	it('requests the bookmark lists that contain the deck', async () => {
		const lists = await api.bookmarks('deck-01');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(BOOKMARKS_URL);
		expect(lists.data).toHaveLength(2);

		const list = first(lists.data);
		expect(list.name).toBe('cEDH staples');
		expect(list.deckCount).toBe(14);
		expect(list.visibility).toBe('public');
		expect(list.createdByUser.userName).toBe('tester');
		expect(list.createdAtUtc).toBeInstanceOf(Date);
	});

	it('trims and encodes the internal id', async () => {
		await api.bookmarks('  deck 01  ');

		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/all/deck%2001/bookmarks`);
	});

	it('rejects an empty internal id before sending the request', async () => {
		const error = await captureError(() => api.bookmarks(' '.repeat(2)));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('internalId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('attaches the session headers', async () => {
		const authenticated = new DecksApi(new JsonReader(fetch, authenticator));

		await authenticated.bookmarks('deck-01');

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		network.use(http.get(BOOKMARKS_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.bookmarks('deck-01'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator));

		const lists = await strict.bookmarks('deck-01');

		expect(lists.data).toHaveLength(2);
	});
});

describe('DecksApi.bulkEdit', () => {
	it('requests the bulk edit view of the deck', async () => {
		const bulk = await api.bulkEdit('deck-01-public');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(BULK_EDIT_URL);
		expect(bulk.boards.mainboard).toContain('1 Island');
		expect(bulk.boards.sideboard).toBe('1 Negate\n');
		expect(bulk.pricingProvider).toBe('cardMarket');
		expect(bulk.allowMultiplePrintings).toBe(false);
	});

	it('rejects an empty public id before sending the request', async () => {
		const error = await captureError(() => api.bulkEdit(''));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('publicId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('attaches the session headers', async () => {
		const authenticated = new DecksApi(new JsonReader(fetch, authenticator));

		await authenticated.bulkEdit('deck-01-public');

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		network.use(http.get(BULK_EDIT_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.bulkEdit('deck-01-public'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator));

		const bulk = await strict.bulkEdit('deck-01-public');

		expect(bulk.boards.mainboard).toContain('1 Island');
	});
});

describe('DecksApi library searches', () => {
	const requestsByKind = {
		bookmarked: () => api.searchBookmarked(),
		followed: () => api.searchFollowed(),
		liked: () => api.searchLiked(),
		personal: () => api.searchPersonal(),
	} as const;

	it('requests the bookmarked decks', async () => {
		const page = await api.searchBookmarked();

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(LIBRARY_SEARCHES.bookmarked);
		expect(page.totalResults).toBe(2);
		expect(page.data.map(deck => deck.id)).toEqual(['deck-01', 'deck-03']);
	});

	it('requests the followed decks', async () => {
		await api.searchFollowed();

		expect(requestedUrl(0).href).toBe(LIBRARY_SEARCHES.followed);
	});

	it('requests the liked decks', async () => {
		const page = await api.searchLiked({ pageNumber: 2, pageSize: 5 });

		expect(requestedUrl(0).href).toBe(`${LIBRARY_SEARCHES.liked}?pageNumber=2&pageSize=5`);
		expect(page.data).toHaveLength(2);
	});

	it('requests the personal decks', async () => {
		const page = await api.searchPersonal();

		expect(requestedUrl(0).href).toBe(LIBRARY_SEARCHES.personal);
		expect(page.data.find(deck => deck.id === 'deck-03')?.folder?.name).toBe('Commander');
		expect(page.data.find(deck => deck.id === 'deck-01')?.folder).toBeUndefined();
	});

	it('rejects an invalid page before sending the request', async () => {
		const error = await captureError(() => api.searchPersonal({ pageSize: 0 }));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('pageSize must be an integer between 1 and 100');
		expect(requests).toHaveLength(0);
	});

	it('attaches the session headers', async () => {
		const authenticated = new DecksApi(new JsonReader(fetch, authenticator));

		await authenticated.searchLiked();

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError on every search without a session', async () => {
		const unauthorized = () => new HttpResponse('unauthorized', { status: 401 });

		network.use(
			http.get(LIBRARY_SEARCHES.bookmarked, unauthorized),
			http.get(LIBRARY_SEARCHES.followed, unauthorized),
			http.get(LIBRARY_SEARCHES.liked, unauthorized),
			http.get(LIBRARY_SEARCHES.personal, unauthorized)
		);

		const errors = await Promise.all(Object.values(requestsByKind).map(search => captureError(search)));

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
	});

	it('validates every fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator));

		const pages = await Promise.all([
			strict.searchBookmarked(),
			strict.searchFollowed(),
			strict.searchLiked(),
			strict.searchPersonal(),
		]);

		for (const page of pages) {
			expect(page.data).toHaveLength(2);
		}

		const personal = await strict.searchPersonal();
		expect(personal.data.find(deck => deck.id === 'deck-03')?.folder?.name).toBe('Commander');
	});

	it('parses a recorded search page', () => {
		const result = DeckSearchSchema.safeParse(librarySearch);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.data).toHaveLength(2);
		}
	});

	it('parses a recorded personal search page with its folders', () => {
		const result = PersonalDeckSearchSchema.safeParse(personalSearch);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.data).toHaveLength(2);
			expect(result.data.data.find(deck => deck.id === 'deck-03')?.folder?.name).toBe('Commander');
		}
	});
});

describe('DecksApi.viewer', () => {
	it('requests what the viewer may do with the deck', async () => {
		const viewer = await api.viewer('deck-01-public');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(VIEWER_URL);
		expect(viewer.isOwner).toBe(true);
		expect(viewer.isBookmarked).toBe(true);
		expect(viewer.isLiked).toBe(false);
		expect(viewer.isPinned).toBe(false);
	});

	it('rejects an empty public id before sending the request', async () => {
		const error = await captureError(() => api.viewer(' '.repeat(1)));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('publicId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('attaches the session headers', async () => {
		const authenticated = new DecksApi(new JsonReader(fetch, authenticator));

		await authenticated.viewer('deck-01-public');

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		network.use(http.get(VIEWER_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.viewer('deck-01-public'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator));

		const viewer = await strict.viewer('deck-01-public');

		expect(viewer.isOwner).toBe(true);
	});
});

describe('library extra schemas', () => {
	it('parses the recorded bookmark lists', () => {
		const result = BookmarksSchema.safeParse(bookmarks);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.data).toHaveLength(2);
		}
	});

	it('rejects a bookmark list without its name', () => {
		const list = without(first(bookmarks.data), 'name');

		expect(BookmarkSchema.safeParse(list).success).toBe(false);
	});

	it('parses the recorded viewer permissions', () => {
		expect(DeckViewerSchema.safeParse(deckViewer).success).toBe(true);
	});

	it('rejects viewer state missing a flag', () => {
		expect(DeckViewerSchema.safeParse(without(deckViewer, 'isLiked')).success).toBe(false);
	});

	it('parses the recorded bulk edit view', () => {
		const result = DeckBulkEditSchema.safeParse(deckBulkEdit);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.boards.mainboard).toContain('1 Island');
		}
	});

	it('rejects a bulk edit payload without its boards', () => {
		expect(DeckBulkEditSchema.safeParse(without(deckBulkEdit, 'boards')).success).toBe(false);
	});

	it('rejects a board that is not decklist text', () => {
		const invalid = { ...deckBulkEdit, boards: { ...deckBulkEdit.boards, mainboard: { cards: {} } } };

		expect(DeckBulkEditSchema.safeParse(invalid).success).toBe(false);
	});
});

describe('deck remote preview schemas', () => {
	it('parses the recorded preview', () => {
		const result = DeckRemotePreviewSchema.safeParse(deckRemotePreview);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.commander?.finish).toBe('nonFoil');
			expect(result.data.provider.deckUrl).toBe('https://archidekt.com/decks/1');
		}
	});

	it('rejects a preview without its provider', () => {
		expect(DeckRemotePreviewSchema.safeParse(without(deckRemotePreview, 'provider')).success).toBe(false);
	});

	it('parses the clone answer with its own schema', () => {
		expect(DeckCloneResultSchema.safeParse(deckCloned).success).toBe(true);
		expect(DeckCloneResultSchema.safeParse(without(deckCloned, 'id')).success).toBe(false);
	});
});

describe('deck folder schemas', () => {
	it('parses the recorded created deck', () => {
		const result = DeckCreateSchema.safeParse(deckCreated);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.publicId).toBe('deck-06-public');
			expect(result.data.boardSummary.boardCounts.sideboard).toBe(1);
			expect(result.data.boardSummary.boardCounts.companions).toBeUndefined();
			expect(result.data.deck?.publicId).toBe('deck-06-public');
			expect(result.data.deck?.tags).toEqual({});
		}
	});

	it('rejects a created deck without its board counts', () => {
		const created = without(deckCreated, 'boardSummary');

		expect(DeckCreateSchema.safeParse(created).success).toBe(false);
	});

	it('accepts a created deck without the optional full deck', () => {
		const created = without(deckCreated, 'deck');

		expect(DeckCreateSchema.safeParse(created).success).toBe(true);
	});

	it('parses a recorded folder page', () => {
		const result = DeckFolderListSchema.safeParse(deckFolders);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.totalPages).toBe(1);
			expect(result.data.data).toHaveLength(3);
		}
	});

	it('rejects a folder without its timestamps', () => {
		const folder = first(deckFolders.data);

		expect(DeckFolderSchema.safeParse(without(folder, 'createdAtUtc')).success).toBe(false);
		expect(DeckFolderSchema.safeParse(without(folder, 'lastUpdatedAtUtc')).success).toBe(false);
	});

	it('rejects a folder page missing its metadata', () => {
		expect(DeckFolderListSchema.safeParse(without(deckFolders, 'totalResults')).success).toBe(false);
	});
});

describe('deck overview schemas', () => {
	it('parses a recorded deck library', () => {
		const result = DeckOverviewSchema.safeParse(deckOverview);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.decks).toHaveLength(5);
			expect(result.data.pinnedDeckIds).toEqual(['deck-01', 'deck-05', 'deck-02']);

			const folderedDeck = result.data.decks.find(deck => deck.id === 'deck-03');
			expect(folderedDeck?.folder?.name).toBe('Commander');
		}
	});

	it('parses a deck without a folder', () => {
		const deck = first(deckOverview.decks);
		const result = DeckSummarySchema.safeParse(without(deck, 'folder'));

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.folder).toBeUndefined();
		}
	});

	it('parses a private deck', () => {
		const deck = deckOverview.decks.find(candidate => candidate.visibility === 'private');
		if (deck === undefined) {
			throw new TypeError('expected a private deck in the fixture');
		}

		const result = DeckSummarySchema.safeParse(deck);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.visibility).toBe('private');
		}
	});

	it('rejects a deck missing a required field', () => {
		const deck = first(deckOverview.decks);

		expect(DeckSummarySchema.safeParse(without(deck, 'name')).success).toBe(false);
	});

	it('rejects a deck library missing its pinned ids', () => {
		expect(DeckOverviewSchema.safeParse(without(deckOverview, 'pinnedDeckIds')).success).toBe(false);
	});

	it('rejects a deck library missing its decks', () => {
		expect(DeckOverviewSchema.safeParse(without(deckOverview, 'decks')).success).toBe(false);
	});
});

const DECK_REF = { id: 'GoaeQ', publicId: 'deck-01-public', version: 7 } as const;

describe('DecksApi.addCard', () => {
	const ADD_URL = `${BASE}/v2/decks/GoaeQ/cards/mainboard`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('adds the card with the mutation headers and parses the new board card', async () => {
		const added: DeckCardMutationType = await authenticated.addCard(DECK_REF, 'mainboard', {
			cardId: 'LGNXZ',
			finish: 'foil',
			quantity: 1,
			usePrefPrinting: false,
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(ADD_URL);
		expect(await requests.at(0)?.json()).toEqual({
			cardId: 'LGNXZ',
			finish: 'foil',
			quantity: 1,
			usePrefPrinting: false,
		});

		expect(added.card.card.name).toContain('Kroxa');
		expect(added.card.boardType).toBe('mainboard');
		expect(added.autoBracket).toBe(2);
	});

	it('sends the deck handle in the concurrency headers', async () => {
		await authenticated.addCard(DECK_REF, 'mainboard', { cardId: 'LGNXZ', quantity: 2 });

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(request?.headers.get('content-type')).toBe('application/json');
	});

	it('leaves the optional fields out of the payload', async () => {
		await authenticated.addCard(DECK_REF, 'sideboard', { cardId: ' LGNXZ ', quantity: 1 });

		expect(await requests.at(0)?.json()).toEqual({ cardId: 'LGNXZ', quantity: 1 });
	});

	it('rejects a card id that is blank before sending the request', async () => {
		const error = await captureError(() =>
			authenticated.addCard(DECK_REF, 'mainboard', { cardId: ' ', quantity: 1 })
		);

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('cardId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('rejects a quantity Moxfield cannot store', async () => {
		const errors = await Promise.all(
			[0, 100, 1.5].map(quantity =>
				captureError(() => authenticated.addCard(DECK_REF, 'mainboard', { cardId: 'LGNXZ', quantity }))
			)
		);

		for (const error of errors) {
			expect(error).toBeInstanceOf(RangeError);
			expect((error as RangeError).message).toBe('quantity must be an integer between 1 and 99');
		}
		expect(requests).toHaveLength(0);
	});

	it('rejects a deck handle without a usable version', async () => {
		const error = await captureError(() =>
			authenticated.addCard({ ...DECK_REF, version: -1 }, 'mainboard', { cardId: 'LGNXZ', quantity: 1 })
		);

		expect(error).toBeInstanceOf(RangeError);
		expect((error as RangeError).message).toBe('version must be a non-negative integer');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.addCard(DECK_REF, 'mainboard', { cardId: 'LGNXZ', quantity: 1 }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.addCard() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const added = await strict.addCard(DECK_REF, 'mainboard', { cardId: 'LGNXZ', quantity: 1 });

		expect(added.card.quantity).toBe(1);
		expect(DeckCardMutationSchema.safeParse(deckCardAdd).success).toBe(true);
	});

	it('rejects a fixture that stops matching the schema', () => {
		expect(DeckCardMutationSchema.safeParse(without(deckCardAdd, 'card')).success).toBe(false);
	});
});

describe('DecksApi.updateCard', () => {
	const UPDATE_URL = `${BASE}/v2/decks/GoaeQ/cards/mainboard/EgDRZ`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('updates the quantity and finish and parses the answer', async () => {
		const updated: DeckCardUpdateResultType = await authenticated.updateCard(DECK_REF, 'mainboard', 'EgDRZ', {
			finish: 'nonFoil',
			quantity: 4,
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(UPDATE_URL);
		expect(await requests.at(0)?.json()).toEqual({ finish: 'nonFoil', quantity: 4 });

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');

		expect(updated.card.name).toContain('Kroxa');
		expect(updated.autoBracket).toBe(2);
	});

	it('sends the per-printing breakdown when the deck mixes printings', async () => {
		await authenticated.updateCard(DECK_REF, 'mainboard', 'EgDRZ', {
			printingData: [
				{
					finish: 'foil',
					id: 'LGNXZ',
					isAlter: false,
					isProxy: false,
					lang: 'en',
					quantity: 2,
				},
			],
			quantity: 2,
		});

		expect(await requests.at(0)?.json()).toEqual({
			printingData: [
				{
					finish: 'foil',
					id: 'LGNXZ',
					isAlter: false,
					isProxy: false,
					lang: 'en',
					quantity: 2,
				},
			],
			quantity: 2,
		});
	});

	it('requires a valid quantity', async () => {
		const error = await captureError(() =>
			authenticated.updateCard(
				DECK_REF,
				'mainboard',
				'EgDRZ',
				{} as unknown as Parameters<DecksApi['updateCard']>[3]
			)
		);

		expect(error).toBeInstanceOf(RangeError);
		expect((error as RangeError).message).toBe('quantity must be an integer between 1 and 99');
		expect(requests).toHaveLength(0);
	});

	it('rejects a quantity Moxfield cannot store', async () => {
		const error = await captureError(() =>
			authenticated.updateCard(DECK_REF, 'mainboard', 'EgDRZ', { quantity: 200 })
		);

		expect(error).toBeInstanceOf(RangeError);
		expect(requests).toHaveLength(0);
	});

	it('rejects a blank card id before sending the request', async () => {
		const error = await captureError(() => authenticated.updateCard(DECK_REF, 'mainboard', '  ', { quantity: 1 }));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('cardId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.updateCard(DECK_REF, 'mainboard', 'EgDRZ', { quantity: 1 }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.updateCard() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const updated = await strict.updateCard(DECK_REF, 'mainboard', 'EgDRZ', { quantity: 4 });

		expect(updated.card.uniqueCardId).toBe('EgDRZ');
		expect(DeckCardUpdateResultSchema.safeParse(deckCardUpdate).success).toBe(true);
	});
});

describe('DecksApi.removeCard', () => {
	const REMOVE_URL = `${BASE}/v2/decks/GoaeQ/cards/mainboard/EgDRZ`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('removes the card and reads the recalculated bracket', async () => {
		const removed: DeckCardRemovalType = await authenticated.removeCard(DECK_REF, 'mainboard', 'EgDRZ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(REMOVE_URL);
		expect(requests.at(0)?.body).toBeNull();

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(request?.headers.get('content-type')).toBeNull();

		expect(removed.autoBracket).toBe(2);
	});

	it('rejects a blank card id before sending the request', async () => {
		const error = await captureError(() => authenticated.removeCard(DECK_REF, 'mainboard', ''));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.removeCard(DECK_REF, 'mainboard', 'EgDRZ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.removeCard() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const removed = await strict.removeCard(DECK_REF, 'mainboard', 'EgDRZ');

		expect(removed.autoBracket).toBe(2);
		expect(DeckCardRemovalSchema.safeParse(deckCardRemoval).success).toBe(true);
		expect(DeckCardRemovalSchema.safeParse({}).success).toBe(true);
	});
});

describe('DecksApi.moveCard', () => {
	const MOVE_URL = `${BASE}/v4/decks/GoaeQ/mainboard/cards/EgDRZ/move-to/sideboard`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('moves the copies with the quantity in the query and reads both boards', async () => {
		const moved: DeckCardMoveType = await authenticated.moveCard(DECK_REF, 'mainboard', 'EgDRZ', 'sideboard', {
			quantity: 1,
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${MOVE_URL}?quantity=1`);
		expect(await requests.at(0)?.json()).toEqual({});

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');

		expect(moved.sourceQuantity).toBe(0);
		expect(moved.sourceDeckCard).toBeUndefined();
		expect(moved.targetDeckCard?.boardType).toBe('sideboard');
		expect(moved.bracket).toBe(3);
	});

	it('sends the printing data the caller provides', async () => {
		await authenticated.moveCard(DECK_REF, 'mainboard', 'EgDRZ', 'sideboard', {
			quantity: 2,
			targetPrintingData: [],
		});

		expect(await requests.at(0)?.json()).toEqual({ targetPrintingData: [] });
	});

	it('rejects a quantity Moxfield cannot store', async () => {
		const error = await captureError(() =>
			authenticated.moveCard(DECK_REF, 'mainboard', 'EgDRZ', 'sideboard', { quantity: 0 })
		);

		expect(error).toBeInstanceOf(RangeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() =>
			api.moveCard(DECK_REF, 'mainboard', 'EgDRZ', 'sideboard', { quantity: 1 })
		);

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.moveCard() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const moved = await strict.moveCard(DECK_REF, 'mainboard', 'EgDRZ', 'sideboard', { quantity: 1 });

		expect(moved.targetDeckCard?.quantity).toBe(1);
		expect(DeckCardMoveSchema.safeParse(deckCardMove).success).toBe(true);
		expect(DeckCardMoveSchema.safeParse(without(deckCardMove, 'sourceQuantity')).success).toBe(false);
	});
});

describe('DecksApi.setCommanders', () => {
	const COMMANDERS_URL = `${BASE}/v4/decks/GoaeQ/commanders`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('replaces the commander board and reads the deck back', async () => {
		const answer = await authenticated.setCommanders(DECK_REF, {
			commanderCardId: 'L39zN',
			commanderSignatureSpellCardId: 'spell-01',
			partnerCardId: 'partner-01',
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(COMMANDERS_URL);
		expect(await requests.at(0)?.json()).toEqual({
			commanderCardId: 'L39zN',
			commanderSignatureSpellCardId: 'spell-01',
			partnerCardId: 'partner-01',
			removeNewFromOtherBoards: true,
			returnOldToMainboard: true,
		});

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');

		expect(answer.deck.publicId).toBe('deck-06-public');
	});

	it('rejects a call without a commander or a partner', async () => {
		const error = await captureError(() => authenticated.setCommanders(DECK_REF, {}));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('setCommanders() needs commanderCardId or partnerCardId');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.setCommanders(DECK_REF, { commanderCardId: 'L39zN' }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setCommanders() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.setCommanders(DECK_REF, { commanderCardId: 'L39zN' });

		expect(answer.deck.publicId).toBe('deck-06-public');
		expect(DeckCommandersSchema.safeParse(deckCommanders).success).toBe(true);
	});
});

describe('DecksApi.setCompanion', () => {
	const COMPANIONS_URL = `${BASE}/v2/decks/GoaeQ/cards/companions`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('fixes the companion and reads it as a board card', async () => {
		const companion: BoardCardType = await authenticated.setCompanion(DECK_REF, 'LGNXZ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(COMPANIONS_URL);
		expect(await requests.at(0)?.json()).toEqual({ cardId: 'LGNXZ' });

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');

		expect(companion.isCompanion).toBe(true);
		expect(companion.boardType).toBe('sideboard');
	});

	it('rejects a blank card id before sending the request', async () => {
		const error = await captureError(() => authenticated.setCompanion(DECK_REF, ' '.repeat(3)));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('cardId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.setCompanion(DECK_REF, 'LGNXZ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setCompanion() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const companion = await strict.setCompanion(DECK_REF, 'LGNXZ');

		expect(companion.isCompanion).toBe(true);
		expect(BoardCardSchema.safeParse(deckCompanion).success).toBe(true);
	});
});

describe('DecksApi.unsetCompanion', () => {
	const COMPANIONS_URL = `${BASE}/v2/decks/GoaeQ/cards/companions`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('clears the companion without a payload', async () => {
		await authenticated.unsetCompanion(DECK_REF);

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(COMPANIONS_URL);
		expect(requests.at(0)?.body).toBeNull();

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.unsetCompanion(DECK_REF));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.unsetCompanion() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.unsetCompanion(DECK_REF);

		expect(answer).toBeUndefined();
	});
});

describe('DecksApi.setFinish', () => {
	const FINISH_URL = `${BASE}/v2/decks/GoaeQ/cards/EgDRZ/finish`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('changes the finish and reads the board card back', async () => {
		const card: DeckCardFinishResultType = await authenticated.setFinish(DECK_REF, 'EgDRZ', 'foil');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(FINISH_URL);
		expect(await requests.at(0)?.json()).toEqual({ finish: 'foil' });

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');

		expect(card.finish).toBe('foil');
		expect(card.isFoil).toBe(true);
		expect(card.cardId).toBe('LGNXZ');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.setFinish(DECK_REF, 'EgDRZ', 'foil'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setFinish() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const card = await strict.setFinish(DECK_REF, 'EgDRZ', 'foil');

		expect(card.finish).toBe('foil');
		expect(DeckCardFinishResultSchema.safeParse(deckCardFinish).success).toBe(true);
	});
});

describe('DecksApi.setEdition', () => {
	const EDITION_URL = `${BASE}/v2/decks/GoaeQ/cards/EgDRZ/edition`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('switches the printing with the finish and reads the board card back', async () => {
		const card: DeckCardEditionResultType = await authenticated.setEdition(DECK_REF, 'EgDRZ', {
			finish: 'etched',
			isAlter: false,
			newEditionCardId: 'Y8PPa',
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(EDITION_URL);
		expect(await requests.at(0)?.json()).toEqual({
			finish: 'etched',
			isAlter: false,
			newEditionCardId: 'Y8PPa',
		});

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');

		expect(card.finish).toBe('etched');
		expect(card.card.id).toBe('LGNXZ');
	});

	it('rejects a blank printing id before sending the request', async () => {
		const error = await captureError(() => authenticated.setEdition(DECK_REF, 'EgDRZ', { newEditionCardId: '  ' }));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('newEditionCardId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.setEdition(DECK_REF, 'EgDRZ', { newEditionCardId: 'Y8PPa' }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setEdition() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const card = await strict.setEdition(DECK_REF, 'EgDRZ', { newEditionCardId: 'Y8PPa' });

		expect(card.finish).toBe('etched');
		expect(DeckCardEditionResultSchema.safeParse(deckCardEdition).success).toBe(true);
	});
});

describe('DecksApi.useCheapest', () => {
	const CHEAPEST_URL = `${BASE}/v3/decks/GoaeQ/use-cheapest`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('repoints the deck with the pricing provider and accepts the empty answer', async () => {
		const answer = await authenticated.useCheapest(DECK_REF, { pricingProvider: 'cardkingdom' });

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(CHEAPEST_URL);
		expect(await requests.at(0)?.json()).toEqual({ pricingProvider: 'cardkingdom' });

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(answer).toBeUndefined();
	});

	it('sends an empty body when no provider is given', async () => {
		await authenticated.useCheapest(DECK_REF);

		expect(await requests.at(0)?.json()).toEqual({});
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.useCheapest(DECK_REF));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.useCheapest() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.useCheapest(DECK_REF);

		expect(answer).toBeUndefined();
	});
});

describe('DecksApi.useCheapestCard', () => {
	const CHEAPEST_CARD_URL = `${BASE}/v2/decks/GoaeQ/cards/EgDRZ/use-cheapest`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('repoints one card and reads the printing it now carries', async () => {
		const card: CardType = await authenticated.useCheapestCard(DECK_REF, 'EgDRZ', {
			pricingProvider: 'cardmarket',
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(CHEAPEST_CARD_URL);
		expect(await requests.at(0)?.json()).toEqual({ pricingProvider: 'cardmarket' });

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');

		expect(card.uniqueCardId).toBe('EgDRZ');
		expect(card.defaultFinish).toBe('nonFoil');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.useCheapestCard(DECK_REF, 'EgDRZ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.useCheapestCard() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const card = await strict.useCheapestCard(DECK_REF, 'EgDRZ');

		expect(card.uniqueCardId).toBe('EgDRZ');
		expect(CardSchema.safeParse(deckCardCheapest).success).toBe(true);
	});
});

describe('DecksApi.usePreferred', () => {
	const PREFERRED_URL = `${BASE}/v3/decks/GoaeQ/use-preferred`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('repoints the deck without a payload and accepts the empty answer', async () => {
		const answer = await authenticated.usePreferred(DECK_REF);

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(PREFERRED_URL);
		expect(requests.at(0)?.body).toBeNull();

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(answer).toBeUndefined();
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.usePreferred(DECK_REF));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.usePreferred() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.usePreferred(DECK_REF);

		expect(answer).toBeUndefined();
	});
});

describe('DecksApi.edhrec', () => {
	const EDHREC_URL = `${BASE}/v2/decks/deck-01-public/edhrec`;
	const FOR_USER_URL = `${BASE}/v2/decks/deck-01-public/edhrec/for-user`;

	it('reads the recommendations of a public deck without a session', async () => {
		const answer: DeckEdhrecType = await api.edhrec('deck-01-public');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(EDHREC_URL);
		expect(await requests.at(0)?.json()).toEqual({});
		expect(requests.at(0)?.headers.get('x-public-deck-id')).toBeNull();

		expect(answer.recs).toHaveLength(2);
		expect(answer.recs[0]?.card.name).toBe('Arcane Signet');
		expect(answer.recs[0]?.score).toBe(32);
		expect(answer.recs[0]?.info.types).toEqual(['Artifact']);
	});

	it('asks for the viewer list with the options in the payload', async () => {
		await api.edhrec('deck-01-public', { excludeLands: true, forUser: true, pricingProvider: ' cardkingdom ' });

		expect(requestedUrl(0).href).toBe(FOR_USER_URL);
		expect(await requests.at(0)?.json()).toEqual({ excludeLands: true, pricingProvider: 'cardkingdom' });
	});

	it('rejects a blank deck id before sending the request', async () => {
		const error = await captureError(() => api.edhrec('  '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('publicDeckId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader());

		const answer = await strict.edhrec('deck-01-public');

		expect(answer.recs).toHaveLength(2);
		expect(DeckEdhrecSchema.safeParse(deckEdhrec).success).toBe(true);
		expect(DeckEdhrecSchema.safeParse(without(deckEdhrec, 'recs')).success).toBe(false);
	});
});

describe('DecksApi colour exclusions', () => {
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);
	const INCLUDE_URL = `${BASE}/v1/decks/GoaeQ/colors/include/EgDRZ`;
	const EXCLUDE_URL = `${BASE}/v1/decks/GoaeQ/colors/exclude/EgDRZ`;

	it('excludes and includes a card with the deck headers', async () => {
		await authenticated.excludeColor(DECK_REF, 'EgDRZ');
		await authenticated.includeColor(DECK_REF, 'EgDRZ');

		expect(requests).toHaveLength(2);
		expect(requests.map(request => request.method)).toEqual(['POST', 'POST']);
		expect(requestedUrl(0).href).toBe(EXCLUDE_URL);
		expect(requestedUrl(1).href).toBe(INCLUDE_URL);

		const request = requests.at(0);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
	});

	it('rejects a blank unique card id before sending the request', async () => {
		const error = await captureError(() => authenticated.excludeColor(DECK_REF, ' '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('uniqueCardId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const excludeError = await captureError(() => api.excludeColor(DECK_REF, 'EgDRZ'));
		const includeError = await captureError(() => api.includeColor(DECK_REF, 'EgDRZ'));

		expect(excludeError).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((excludeError as Error).message).toBe('decks.excludeColor() needs a session');
		expect(includeError).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((includeError as Error).message).toBe('decks.includeColor() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		await strict.excludeColor(DECK_REF, 'EgDRZ');
		const answer = await strict.includeColor(DECK_REF, 'EgDRZ');

		expect(answer).toBeUndefined();
	});
});

const CARD_OVERRIDES = {
	setCmcOverride: { method: 'POST', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-cmc-override' },
	setColorIdentityOverride: { method: 'PUT', path: '/v2/decks/GoaeQ/cards/EgDRZ/color-id-override' },
	setManaCostOverride: { method: 'POST', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-mana-cost-override' },
	setPrimaryTypeOverride: { method: 'POST', path: '/v1/decks/GoaeQ/cards/EgDRZ/use-primary-type-override' },
	unsetCmcOverride: { method: 'DELETE', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-cmc-override' },
	unsetColorIdentityOverride: { method: 'DELETE', path: '/v2/decks/GoaeQ/cards/EgDRZ/color-id-override' },
	unsetManaCostOverride: { method: 'DELETE', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-mana-cost-override' },
	unsetPrimaryTypeOverride: { method: 'DELETE', path: '/v1/decks/GoaeQ/cards/EgDRZ/use-primary-type-override' },
} as const;

type CardOverride = keyof typeof CARD_OVERRIDES;

async function applyOverride(decks: DecksApi, override: CardOverride): Promise<unknown> {
	if (override === 'setColorIdentityOverride') {
		return decks.setColorIdentityOverride(DECK_REF, 'EgDRZ', ['B', 'R']);
	}

	return decks[override](DECK_REF, 'EgDRZ');
}

const OVERRIDE_NAMES = Object.keys(CARD_OVERRIDES) as CardOverride[];

describe('DecksApi card overrides', () => {
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('turns every override on and off with the deck headers', async () => {
		await Promise.all(OVERRIDE_NAMES.map(override => applyOverride(authenticated, override)));

		expect(requests).toHaveLength(OVERRIDE_NAMES.length);

		const sent = requests.map(request => `${request.method} ${new URL(request.url).pathname}`);
		const expected = OVERRIDE_NAMES.map(
			override => `${CARD_OVERRIDES[override].method} ${CARD_OVERRIDES[override].path}`
		);
		expect(sent.toSorted((left, right) => left.localeCompare(right))).toEqual(
			expected.toSorted((left, right) => left.localeCompare(right))
		);

		for (const request of requests) {
			expect(request.headers.get('x-public-deck-id')).toBe('deck-01-public');
			expect(request.headers.get('x-deck-version')).toBe('7');
		}
	});

	it('sends the colour identity the override sets', async () => {
		await authenticated.setColorIdentityOverride(DECK_REF, 'EgDRZ', ['B', 'R']);

		expect(await requests.at(0)?.json()).toEqual({ colorIdentityOverride: ['B', 'R'] });

		const request = requests.at(0);
		expect(request?.headers.get('content-type')).toBe('application/json');
	});

	it('sends no payload for the toggles without a body', async () => {
		await authenticated.setCmcOverride(DECK_REF, 'EgDRZ');

		expect(requests.at(0)?.body).toBeNull();
	});

	it('throws UnauthenticatedMoxfieldError for every override without a session', async () => {
		const errors = await Promise.all(
			OVERRIDE_NAMES.map(override => captureError(() => applyOverride(api, override)))
		);

		for (const [index, error] of errors.entries()) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
			expect((error as Error).message).toBe(`decks.${OVERRIDE_NAMES[index] ?? ''}() needs a session`);
		}
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answers = await Promise.all(OVERRIDE_NAMES.map(override => applyOverride(strict, override)));

		for (const answer of answers) {
			expect(answer).toBeUndefined();
		}
	});
});
