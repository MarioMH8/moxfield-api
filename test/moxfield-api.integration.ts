import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import process from 'node:process';

import { beforeAll, describe, expect, it } from 'bun:test';

import type { CardType, DeckListType, DeckOverviewType, DeckSearchType, DeckSummaryType } from '../src';
import MoxfieldApi from '../src';
import NotFoundMoxfieldError from '../src/error/not-found.error';
import StrictMoxfieldApi from '../src/moxfield-api.strict';
import createFetcher from './fetcher';

const decks = [
	'zpF7IZNK1UOUm800YcNa8w',
	'AVn88Fg6wEKJlanM7hp-UQ',
	'zzpX3bf9HUWWyz3xfPLPSA',
	'sYPYT0j7e0ynfAhqQnQ34Q',
	'0eAo6mKFnkm33et94L9xcw',
	'JHJNPU26_U6DN9Pt7-EWhg',
	'gszeUVGkWEKJKI7IUvsV9g',
	'vh511ix7TUazHGSuH75fRw',
	'QXXHQKdslk-w1wF73huQJA',
	'3rSpv0GzX0uyTwZO-64tKQ',
	'jmxBjBorlESr7AUe-qEpdQ',
	'238SYpWztkeeibwf5XnBoA',
	'G8mskkjteES7TUUghfXX5w',
	'BAqsr-nr3EC-c3hW4DSSjw',
	'K3cp7XNcDkSXp-K6Eg7lhg',
	'ahaLbinAG0WBmcSu0rhc4Q',
	'https://moxfield.com/decks/f-K2-xxOhUW807uf1SdheA',
	'https://moxfield.com/decks/sepRQdrvuUG9ctVMBgepAA',
	'https://www.moxfield.com/decks/s65XSsJdRUqhZw4EmoedOA',
	'https://moxfield.com/decks/dp8QKvCr3EqGF9-qu5Zzfg',
	'https://moxfield.com/decks/pn2RZRo48EGUucqr4CTCPA',
];

const notFound = [
	/*
	 * 'https://moxfield.com/decks/PwGdlurB3EGDJ6HbDRx-2g',
	 * 'https://www.moxfield.com/decks/f29zyYl6IkSZlYxS2IMA8Q',
	 * 'https://moxfield.com/decks/oww8YuIatkaj25VXdvf8xQ',
	 */
	'9KgA_iH0nUiKkAn8W4g7yw',
	'2jDFBmNQbUuNd0hCXAdN-Q',
	'dP3gY_Q4HUKiJwSpbbxHiQ',
	'wm7tBo47yE6Cs8e8yG3pxQ',
	'vbwntQA3vEe5t09mkytqEw',
	'_8XUkF8UV0-tNS-a-yhNJg',
	'W7zhmkL7lU25QcCyn3EPhw',
	'r1UXi2eZ7EqH8Ja3G4-SHA',
	'q6fGFZsn-kyEkFk-uPVbCg',
	'https://moxfield.com/decks/AS-5NUNKi0yCxNtTasmF7g',
];

describe('moxfield-api', () => {
	let api: MoxfieldApi;
	beforeAll(async () => {
		api = new MoxfieldApi({ fetcher: await createFetcher() });
	});
	describe('deckList', () => {
		describe.each(decks)(`findById('%s')`, id => {
			it('should works as expected', () => {
				let deckList: DeckListType | undefined;
				expect(async () => {
					deckList = await api.deckList.findById(id);
				}).not.toThrow();

				expect(deckList).toBeDefined();
			}, 10_000);
		});
		describe.each(notFound)(`findById('%s')`, id => {
			it('should throw not found', () => {
				const findById = async () => {
					await api.deckList.findById(id);
				};
				const expectedError = new NotFoundMoxfieldError();
				expect(findById).toThrow(expectedError);
				expect(findById).toThrow(NotFoundMoxfieldError);
			});
		});
	});

	describe('deckSearch', () => {
		describe('search', () => {
			it('should return paginated results for a known commander', async () => {
				const result: DeckSearchType = await api.deckSearch.search({
					// Ozai, the Phoenix King
					commanderCardId: 'b5Xg6',
					fmt: 'commander',
					pageNumber: 1,
					pageSize: 10,
				});

				expect(result.pageNumber).toBe(1);
				expect(result.pageSize).toBe(10);
				expect(result.totalResults).toBeGreaterThan(0);
				expect(result.totalPages).toBeGreaterThan(0);
				expect(result.data.length).toBeGreaterThan(0);
			}, 10_000);

			it('each result should have required fields', async () => {
				const result: DeckSearchType = await api.deckSearch.search({
					commanderCardId: 'b5Xg6',
					fmt: 'commander',
					pageSize: 5,
				});

				for (const deck of result.data) {
					expect(deck.id).toBeDefined();
					expect(deck.name).toBeDefined();
					expect(deck.format).toBe('commander');
					expect(deck.publicId).toBeDefined();
					expect(typeof deck.mainboardCount).toBe('number');
					expect(typeof deck.likeCount).toBe('number');
				}
			}, 10_000);
		});

		describe('searchTop', () => {
			it('limit should control the number of results returned', async () => {
				const result: DeckSearchType = await api.deckSearch.searchTop({
					commanderCardId: 'b5Xg6',
					limit: 3,
				});

				expect(result.data.length).toBeLessThanOrEqual(3);
			}, 10_000);

			it('limit returns exactly the requested number of results when sufficient results exist', async () => {
				const limit = 7;
				const result: DeckSearchType = await api.deckSearch.searchTop({
					commanderCardId: 'b5Xg6',
					limit,
				});

				expect(result.data.length).toBe(limit);
			}, 10_000);

			it('limit spanning multiple pages aggregates results without duplicates', async () => {
				const limit = 12;
				const result: DeckSearchType = await api.deckSearch.searchTop({
					fmt: 'commander',
					limit,
					pageSize: 5,
					sort: 'mostViewed',
				});

				expect(result.data.length).toBe(limit);
				const uniqueIds = new Set(result.data.map(d => d.id));
				expect(uniqueIds.size).toBe(limit);
			}, 15_000);

			it('sort: "recent" should return results ordered by most recently updated', async () => {
				const result: DeckSearchType = await api.deckSearch.searchTop({
					commanderCardId: 'b5Xg6',
					limit: 10,
					sort: 'recent',
				});

				expect(result.data.length).toBeGreaterThan(1);
				const firstDate = result.data.at(0)?.lastUpdatedAtUtc ?? new Date(0);
				const lastDate = result.data.at(-1)?.lastUpdatedAtUtc ?? new Date(0);
				expect(firstDate.getTime()).toBeGreaterThanOrEqual(lastDate.getTime());
			}, 10_000);

			it('sort: "mostLiked" should return results ordered by descending like count', async () => {
				const result: DeckSearchType = await api.deckSearch.searchTop({
					commanderCardId: 'b5Xg6',
					limit: 10,
					sort: 'mostLiked',
				});

				expect(result.data.length).toBeGreaterThan(1);
				for (let index = 0; index < result.data.length - 1; index++) {
					expect(result.data.at(index)?.likeCount ?? 0).toBeGreaterThanOrEqual(
						result.data.at(index + 1)?.likeCount ?? 0
					);
				}
			}, 10_000);

			it('sort: "mostViewed" should return results ordered by descending view count', async () => {
				const result: DeckSearchType = await api.deckSearch.searchTop({
					commanderCardId: 'b5Xg6',
					limit: 10,
					sort: 'mostViewed',
				});

				expect(result.data.length).toBeGreaterThan(1);
				for (let index = 0; index < result.data.length - 1; index++) {
					expect(result.data.at(index)?.viewCount ?? 0).toBeGreaterThanOrEqual(
						result.data.at(index + 1)?.viewCount ?? 0
					);
				}
			}, 10_000);
		});
	});

	describe('cardsNamed', () => {
		describe('findByName', () => {
			it('should return matching cards respecting the count limit', async () => {
				const result: { cards: CardType[] } = await api.cardsNamed.findByName('Ozai', 5);

				expect(result.cards.length).toBeGreaterThan(0);
				expect(result.cards.length).toBeLessThanOrEqual(5);
			}, 10_000);

			it('each card should have required fields', async () => {
				const result: { cards: CardType[] } = await api.cardsNamed.findByName('Ozai', 3);

				for (const card of result.cards) {
					expect(card.id).toBeDefined();
					expect(card.name).toBeDefined();
					expect(card.scryfall_id).toBeDefined();
				}
			}, 10_000);
		});

		describe('findFirstByName', () => {
			it('should return the correct card for an exact name', async () => {
				const card = await api.cardsNamed.findFirstByName('Ozai, the Phoenix King');

				expect(card).toBeDefined();
				expect(card?.name).toBe('Ozai, the Phoenix King');
				expect(card?.id).toBeDefined();
			}, 10_000);

			it('returned card id should be usable in deckSearch', async () => {
				const card = await api.cardsNamed.findFirstByName('Ozai, the Phoenix King');

				expect(card).toBeDefined();

				const result: DeckSearchType = await api.deckSearch.search({
					commanderCardId: card?.id ?? '',
					fmt: 'commander',
					pageSize: 5,
				});

				expect(result.totalResults).toBeGreaterThan(0);
				expect(result.data.length).toBeGreaterThan(0);
			}, 10_000);
		});
	});
});

describe('moxfield-api/strict', () => {
	let strictApi: StrictMoxfieldApi;
	beforeAll(async () => {
		strictApi = new StrictMoxfieldApi({ fetcher: await createFetcher() });
	});

	it('validates a real deck payload', async () => {
		const deck: DeckListType = await strictApi.deckList.findById('oEWXWHM5eEGMmopExLWRCA');

		expect(deck.name).toBeDefined();
		expect(deck.createdAtUtc).toBeInstanceOf(Date);
	}, 20_000);

	it('throws the same not-found error', async () => {
		let error: unknown;
		try {
			await strictApi.deckList.findById('9KgA_iH0nUiKkAn8W4g7yw');
		} catch (error_) {
			error = error_;
		}

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
	}, 20_000);
});

/*
 * The authenticated surface is opt-in: set `MOXFIELD_AUTH_FILE` to the JSON
 * written by `moxfield-api login` and run the integration suite. The rotated
 * refresh token is written back, so the file stays usable.
 */
const authFile = process.env['MOXFIELD_AUTH_FILE'];

/**
 * Replaces the session atomically, so a crash never truncates the developer's
 * auth file, and keeps the rotated refresh token on disk.
 */
function persistAuth(file: string, refreshToken: string): void {
	const current = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
	const temporary = `${file}.${randomUUID()}.tmp`;

	writeFileSync(temporary, `${JSON.stringify({ ...current, refreshToken }, undefined, 2)}\n`, { mode: 0o600 });
	renameSync(temporary, file);
}

if (authFile !== undefined) {
	describe('deck library (authenticated)', () => {
		let api: StrictMoxfieldApi;
		let overview: DeckOverviewType;

		beforeAll(async () => {
			const stored = JSON.parse(readFileSync(authFile, 'utf8')) as {
				accessToken?: string;
				refreshToken: string;
				userId: string;
			};
			api = new StrictMoxfieldApi({
				auth: {
					...stored,
					onRefresh: token => {
						persistAuth(authFile, token);
					},
				},
				fetcher: await createFetcher(),
			});
			overview = await api.decks.list();
		}, 20_000);

		it('reads every deck of the signed-in account', () => {
			expect(overview.decks.length).toBeGreaterThan(0);
			expect(overview.decks.at(0)?.lastUpdatedAtUtc).toBeInstanceOf(Date);

			const pinned = overview.decks.filter(deck => deck.isPinned).map(deck => deck.id);
			expect(pinned.toSorted((left, right) => left.localeCompare(right))).toEqual(
				overview.pinnedDeckIds.toSorted((left, right) => left.localeCompare(right))
			);
		});

		it('lists the folders of the library', async () => {
			const folders = await api.decks.folders({ pageSize: 10 });

			expect(folders.pageSize).toBe(10);
			expect(folders.pageNumber).toBe(1);
			expect(Array.isArray(folders.data)).toBe(true);
			expect(folders.data.every(folder => folder.createdAtUtc instanceof Date)).toBe(true);
		}, 20_000);

		it('reads the deleted decks of the account', async () => {
			const deck = firstDeck(overview);

			const deleted = await api.decks.deleted(deck.createdByUser.userName);

			expect(Array.isArray(deleted.data)).toBe(true);
			expect(deleted.data.every(candidate => candidate.deletedAtUtc instanceof Date)).toBe(true);
		}, 20_000);

		it('reads the bookmark lists of a deck', async () => {
			const deck = firstDeck(overview);

			const lists = await api.decks.bookmarks(deck.id);

			expect(Array.isArray(lists.data)).toBe(true);
		}, 20_000);

		it('reads the viewer permissions of a deck', async () => {
			const deck = firstDeck(overview);

			const viewer = await api.decks.viewer(deck.publicId);

			expect(typeof viewer.isOwner).toBe('boolean');
			expect(typeof viewer.isBookmarked).toBe('boolean');
		}, 20_000);

		it('reads the bulk edit boards of a deck', async () => {
			const deck = firstDeck(overview);

			const bulk = await api.decks.bulkEdit(deck.publicId);

			expect(typeof bulk.boards).toBe('object');
			expect(typeof bulk.boards.mainboard).toBe('string');
		}, 20_000);

		it('runs the four personal searches', async () => {
			const pages = await Promise.all([
				api.decks.searchLiked({ pageSize: 1 }),
				api.decks.searchFollowed({ pageSize: 1 }),
				api.decks.searchPersonal({ pageSize: 1 }),
				api.decks.searchBookmarked({ pageSize: 1 }),
			]);

			for (const page of pages) {
				expect(page.pageSize).toBe(1);
				expect(page.data.length).toBeLessThanOrEqual(1);
			}
		}, 30_000);
	});
}

/**
 *Reads the first deck of the library, which the authenticated suite assumes.
 */
function firstDeck(overview: DeckOverviewType): DeckSummaryType {
	const deck = overview.decks.at(0);
	if (deck === undefined) {
		throw new TypeError('the signed-in account has no decks');
	}

	return deck;
}
