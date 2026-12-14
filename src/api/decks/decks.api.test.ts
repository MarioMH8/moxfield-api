import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { deckFolders, deckOverview, deletedDecks, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import type { DeckFolderListType, DeckOverviewType } from '../../schema';
import {
	DeckFolderListSchema,
	DeckFolderSchema,
	DeckOverviewSchema,
	DeckSummarySchema,
	DeletedDeckSchema,
	DeletedDecksSchema,
} from '../../schema';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const DECKS_URL = `${BASE}/v3/decks`;
const FOLDERS_URL = `${BASE}/v1/deck-folders`;
const DELETED_URL = `${BASE}/decks/tester/deleted`;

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

describe('DecksApi.deleted', () => {
	it('requests the deleted decks of the user', async () => {
		const deleted = await api.deleted('tester');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(DELETED_URL);
		expect(deleted.data).toHaveLength(1);

		const deck = first(deleted.data);
		expect(deck.name).toBe('Deck 03 (deleted)');
		expect(deck.visibility).toBe('deleted');
		expect(deck.deletedAtUtc).toBeInstanceOf(Date);
	});

	it('trims and encodes the user name', async () => {
		await api.deleted('  Moxfield Tester  ');

		expect(requestedUrl(0).href).toBe(`${BASE}/decks/Moxfield%20Tester/deleted`);
	});

	it('rejects an empty user name before sending the request', async () => {
		const error = await captureError(() => api.deleted(' '.repeat(2)));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('username must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('attaches the session headers', async () => {
		const authenticated = new DecksApi(new JsonReader(fetch, authenticator));

		await authenticated.deleted('tester');

		const request = requests.at(0);
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		network.use(http.get(DELETED_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.deleted('tester'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator));

		const deleted = await strict.deleted('tester');

		expect(deleted.data).toHaveLength(1);
		expect(deleted.data.at(0)?.deletedAtUtc).toBeInstanceOf(Date);
	});
});

describe('deleted deck schemas', () => {
	it('parses a recorded deleted deck list', () => {
		const result = DeletedDecksSchema.safeParse(deletedDecks);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.data).toHaveLength(1);
		}
	});

	it('rejects a deleted deck without its deletion date', () => {
		const deck = first(deletedDecks.data);

		expect(DeletedDeckSchema.safeParse(without(deck, 'deletedAtUtc')).success).toBe(false);
	});

	it('rejects a deleted deck outside the deleted visibility', () => {
		const deck = first(deletedDecks.data);

		expect(DeletedDeckSchema.safeParse({ ...deck, visibility: 'unlisted' }).success).toBe(false);
	});
});

describe('deck folder schemas', () => {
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
