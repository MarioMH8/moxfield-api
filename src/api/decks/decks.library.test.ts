import { describe, expect, it } from 'bun:test';

import {
	bookmarks,
	deckBulkEdit,
	deckFolders,
	deckOverview,
	deckViewer,
	deletedDecks,
	librarySearch,
	personalSearch,
} from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

/*
 * The whole library surface on the strict entrypoint, driven by the recorded
 * fixtures: `decks.list()` plus every read added around it. A fixture that
 * stops matching its schema, or an endpoint that stops being wired to its
 * response, fails here before the live suite has to pay for a request.
 */

const AUTH = { accessToken: 'token', userId: 'APbWA' };

const RESPONSES: ReadonlyMap<string, unknown> = new Map<string, unknown>([
	['/decks/tester/deleted', deletedDecks],
	['/v1/deck-folders', deckFolders],
	['/v1/decks/bookmarked/search', librarySearch],
	['/v2/decks/all/deck-01-public/viewer', deckViewer],
	['/v2/decks/all/deck-01/bookmarks', bookmarks],
	['/v2/decks/deck-01/bulk-edit', deckBulkEdit],
	['/v2/decks/followed/search', librarySearch],
	['/v2/decks/liked/search', librarySearch],
	['/v2/decks/personal/search', personalSearch],
	['/v3/decks', deckOverview],
]);

function libraryFetcher(calls: URL[]): typeof fetch {
	return ((input: Request | string | URL) => {
		const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
		calls.push(url);

		const body = RESPONSES.get(url.pathname);
		if (body === undefined) {
			return Promise.resolve(new Response('not found', { status: 404 }));
		}

		return Promise.resolve(
			Response.json(body as Record<string, unknown>, { headers: { 'content-type': 'application/json' } })
		);
	}) as typeof fetch;
}

describe('deck library on the strict entrypoint', () => {
	it('validates every read of the library surface', async () => {
		const calls: URL[] = [];
		const api = new StrictMoxfieldApi({ auth: AUTH, fetcher: libraryFetcher(calls) });

		const [overview, folders, deleted, lists, viewer, bulk, liked, followed, personal, bookmarked] =
			await Promise.all([
				api.decks.list(),
				api.decks.folders(),
				api.decks.deleted('tester'),
				api.decks.bookmarks('deck-01'),
				api.decks.viewer('deck-01-public'),
				api.decks.bulkEdit('deck-01'),
				api.decks.searchLiked(),
				api.decks.searchFollowed(),
				api.decks.searchPersonal(),
				api.decks.searchBookmarked(),
			]);

		expect(calls).toHaveLength(10);

		expect(overview.decks).toHaveLength(5);
		expect(overview.pinnedDeckIds).toEqual(['deck-01', 'deck-05', 'deck-02']);
		expect(overview.decks.at(0)?.createdAtUtc).toBeInstanceOf(Date);

		expect(folders.data).toHaveLength(3);
		expect(folders.data.at(0)?.lastUpdatedAtUtc).toBeInstanceOf(Date);

		expect(deleted.data.at(0)?.visibility).toBe('deleted');
		expect(deleted.data.at(0)?.deletedAtUtc).toBeInstanceOf(Date);

		expect(lists.data).toHaveLength(2);
		expect(viewer.isOwner).toBe(true);
		expect(bulk.boards.mainboard).toContain('1 Island');

		for (const page of [liked, followed, personal, bookmarked]) {
			expect(page.totalResults).toBe(2);
			expect(page.data).toHaveLength(2);
		}

		expect(personal.data.find(deck => deck.id === 'deck-03')?.folder?.name).toBe('Commander');
	});

	it('keeps the decks.list contract inside the library surface', async () => {
		const calls: URL[] = [];
		const api = new StrictMoxfieldApi({ auth: AUTH, fetcher: libraryFetcher(calls) });

		const overview = await api.decks.list();

		expect(calls.map(url => url.pathname)).toEqual(['/v3/decks']);
		expect(overview.decks.every(deck => overview.pinnedDeckIds.includes(deck.id) || !deck.isPinned)).toBe(true);
	});
});
