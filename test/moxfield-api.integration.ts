import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import process from 'node:process';

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';

import type {
	BoardCardType,
	BoardTypeType,
	CardType,
	DeckListType,
	DeckOverviewType,
	DeckSearchType,
	DeckSummaryType,
} from '../src';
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

async function createAuthenticatedApi(): Promise<StrictMoxfieldApi> {
	if (authFile === undefined) {
		throw new TypeError('MOXFIELD_AUTH_FILE is required');
	}
	const stored = JSON.parse(readFileSync(authFile, 'utf8')) as {
		accessToken?: string;
		refreshToken: string;
		userId: string;
	};

	return new StrictMoxfieldApi({
		auth: {
			...stored,
			onRefresh: token => {
				persistAuth(authFile, token);
			},
		},
		fetcher: await createFetcher(),
	});
}

async function bestEffort(run: () => Promise<unknown>): Promise<void> {
	try {
		await run();
	} catch {
		// Cleanup is best effort so a failure does not hide the test result.
	}
}

if (authFile !== undefined) {
	describe('deck library (authenticated)', () => {
		let api: StrictMoxfieldApi;
		let overview: DeckOverviewType;

		beforeAll(async () => {
			api = await createAuthenticatedApi();
			overview = await api.decks.list();
		}, 20_000);

		it('bootstraps the account context from the refresh cookie', async () => {
			const context = await api.account.startup();

			expect(context.refresh.user_id).toBeString();
			expect(context.refresh.expiration).toBeInstanceOf(Date);
			expect(Array.isArray(context.muted)).toBe(true);
			expect(context.commanderBrackets.rulesVersion).toBeGreaterThan(0);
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

		describe('phase 1 deck lifecycle (authenticated)', () => {
			const suffix = String(Date.now());
			let api: StrictMoxfieldApi;
			let deck: DeckListType;
			let deckId = '';
			let publicId = '';
			let folderId: string | undefined;
			let isDeckDeleted = false;

			function reference(): { id: string; publicId: string; version: number } {
				return { id: deck.id, publicId: deck.publicId, version: deck.version };
			}

			function cards(board: BoardTypeType): BoardCardType[] {
				return Object.values(deck.boards[board]?.cards ?? {});
			}

			function findCard(board: BoardTypeType, name: string): BoardCardType {
				const card = cards(board).find(candidate => candidate.card.name === name);
				if (card === undefined) {
					throw new TypeError(`expected ${name} on the ${board}`);
				}

				return card;
			}

			async function refreshDeck(): Promise<DeckListType> {
				deck = await api.deckList.findById(publicId);

				return deck;
			}

			beforeAll(async () => {
				api = await createAuthenticatedApi();
				const created = await api.decks.create({
					format: 'commander',
					importText: '1 Sol Ring\n1 Arcane Signet\n1 Sol Talisman',
					name: `moxfield-api [e2e] phase 1 ${suffix}`,
					visibility: 'private',
				});
				publicId = created.publicId;
				deck = await api.deckList.findById(publicId);
				deckId = deck.id;
			}, 30_000);

			afterAll(async () => {
				if (folderId !== undefined) {
					const currentFolder = folderId;
					await bestEffort(() => api.decks.deleteFolder(currentFolder));
				}
				await bestEffort(async () => {
					const tagPage = await api.tags.list({ deckId, pageSize: 100 });
					await Promise.allSettled(
						tagPage.data.map(tag => api.tags.delete(tag.id, { deckId, pageSize: 100 }))
					);
				});
				await bestEffort(async () => {
					const allTags = await api.tags.list({ pageSize: 100 });
					const ours = allTags.data.filter(tag => tag.name.includes(suffix));
					await Promise.allSettled(
						ours.map(tag =>
							api.tags.delete(tag.id, {
								deckId: tag.deckId ?? tag.deck?.id,
								pageSize: 100,
							})
						)
					);
				});
				if (!isDeckDeleted) {
					await bestEffort(() => api.decks.unpin(deckId));
					await bestEffort(() => api.decks.unbookmark(deckId));
					await bestEffort(() => api.decks.delete(deckId));
				}
			}, 30_000);

			it('clones a public deck and previews a remote one', async () => {
				const clone = await api.decks.clone('oEWXWHM5eEGMmopExLWRCA', {
					includePrimer: false,
					includeTags: false,
					name: `moxfield-api [e2e] phase 1 clone ${suffix}`,
				});

				try {
					expect(clone.id).toBeString();
					expect(clone.publicId).toBeString();
					const clonedDeck = await api.deckList.findById(clone.publicId);
					expect(clonedDeck.publicId).toBe(clone.publicId);
				} finally {
					await api.decks.delete(clone.id);
				}

				const preview = await api.decks.remotePreview('https://archidekt.com/decks/1');
				expect(preview.provider.provider).toBe('archidekt');
				expect(preview.name.length).toBeGreaterThan(0);
			}, 30_000);

			it('manages folders, deck settings, imports and view settings', async () => {
				const folderName = `moxfield integration ${String(Date.now())}`;
				const folder = await api.decks.createFolder(folderName);
				folderId = folder.id;
				const renamed = await api.decks.updateFolder(folder.id, `${folderName} renamed`);
				expect(renamed.name).toBe(`${folderName} renamed`);
				await api.decks.addDeckToFolder(folder.id, deckId);
				await refreshDeck();
				expect(deck.folder?.id).toBe(folder.id);

				const filtered = await api.decks.folders({ filter: 'moxfield integration', pageSize: 10 });
				expect(filtered.data.some(candidate => candidate.id === folder.id)).toBe(true);

				const updated = await api.decks.update(reference(), {
					description: 'phase 1 integration',
					format: 'commander',
					name: `moxfield-api [e2e] phase 1 updated ${suffix}`,
					visibility: 'unlisted',
				});
				expect(updated.exportId).toBeString();
				expect(Array.isArray(updated.mediaLinks)).toBe(true);
				await api.decks.setVisibility(reference(), 'public');
				await refreshDeck();
				expect(deck.visibility).toBe('public');

				const importedText = await api.decks.importText(deckId, '1 Command Tower');
				expect(importedText.isSuccessful).toBe(true);
				const importedFile = await api.decks.importFile(
					deckId,
					new File(['1 Sol Ring\n1 Arcane Signet\n1 Sol Talisman\n'], 'deck.txt', { type: 'text/plain' }),
					{ replaceAll: true }
				);
				expect(importedFile.isSuccessful).toBe(true);
				await refreshDeck();

				const saved = await api.decks.saveBoards(reference(), {
					boards: { mainboard: '1 Sol Ring\n1 Arcane Signet\n1 Sol Talisman', sideboard: '' },
				});
				expect(saved.isSuccessful).toBe(true);
				expect(saved.boardSummary.boardCounts.mainboard).toBe(3);
				await refreshDeck();

				const bulk = await api.decks.bulkEdit(publicId);
				expect(bulk.boards.mainboard).toContain('Sol Talisman');

				const view = {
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
				await api.decks.setViewSettings(reference(), view);
				await api.decks.setMyViewSettings(reference(), view);
				await api.decks.resetMyViewSettings(reference());
				await api.decks.resetViewSettings(reference());

				await api.decks.setPrimer(reference(), '# Phase 1 integration');
				const primer = await api.deckList.primer(publicId);
				expect(primer.content).toBe('# Phase 1 integration');
				const bracket = await api.decks.setBracket(reference(), { userBracket: 2 });
				expect(bracket.userBracket).toBe(2);
				await refreshDeck();
				expect(deck.userBracket).toBe(2);

				await api.decks.removeDeckFromFolder(folder.id, deckId);
				await refreshDeck();
				expect(deck.folder).toBeUndefined();
				await api.decks.deleteFolder(folder.id);
				folderId = undefined;
			}, 60_000);

			it('pins, reorders and bookmarks the deck', async () => {
				await api.decks.pin(deckId);
				const pinned = await api.decks.list();
				expect(pinned.decks.find(candidate => candidate.id === deckId)?.isPinned).toBe(true);
				await api.decks.reorderPins([deckId]);
				await api.decks.unpin(deckId);

				await api.decks.bookmark(deckId);
				const bookmarked = await api.decks.viewer(publicId);
				expect(bookmarked.isBookmarked).toBe(true);
				await api.decks.unbookmark(deckId);
				const unbookmarked = await api.decks.viewer(publicId);
				expect(unbookmarked.isBookmarked).toBe(false);
			}, 30_000);

			it('manages cards, printings, overrides and companions', async () => {
				await refreshDeck();
				const commandTower = await api.cardsNamed.findFirstByName('Command Tower');
				const atraxa = await api.cardsNamed.findFirstByName(`Atraxa, Praetors' Voice`);
				const lurrus = await api.cardsNamed.findFirstByName('Lurrus of the Dream-Den');
				if (commandTower === undefined || atraxa === undefined || lurrus === undefined) {
					throw new TypeError('expected the live card lookups to resolve');
				}

				const added = await api.decks.addCard(reference(), 'sideboard', {
					cardId: commandTower.id,
					quantity: 1,
				});
				expect(added.card.card.name).toBe('Command Tower');
				await refreshDeck();

				const talisman = findCard('mainboard', 'Sol Talisman');
				const updated = await api.decks.updateCard(reference(), 'mainboard', talisman.card.id, {
					finish: 'nonFoil',
					quantity: 2,
				});
				expect(updated.card.uniqueCardId).toBe(talisman.card.uniqueCardId);
				await refreshDeck();

				const finished = await api.decks.setFinish(reference(), talisman.card.id, 'foil');
				expect(finished.finish).toBe('foil');
				expect(finished.isFoil).toBe(true);
				await refreshDeck();

				const solRing = findCard('mainboard', 'Sol Ring');
				const printings = await api.cardsNamed.findByName('Sol Ring', 20);
				const otherPrinting = printings.cards.find(
					candidate =>
						candidate.uniqueCardId === solRing.card.uniqueCardId && candidate.id !== solRing.card.id
				);
				if (otherPrinting === undefined) {
					throw new TypeError('expected another printing of Sol Ring');
				}
				const edition = await api.decks.setEdition(reference(), solRing.card.id, {
					newEditionCardId: otherPrinting.id,
				});
				expect(edition.card.uniqueCardId).toBe(solRing.card.uniqueCardId);
				await refreshDeck();

				const commanders = await api.decks.setCommanders(reference(), { commanderCardId: atraxa.id });
				expect(commanders.deck.publicId).toBe(publicId);
				await refreshDeck();
				const companion = await api.decks.setCompanion(reference(), lurrus.id);
				expect(companion.boardType).toBe('companions');
				await refreshDeck();
				await api.decks.unsetCompanion(reference());
				await refreshDeck();

				const tags = await api.decks.setCardTags(reference(), talisman.card.id, [
					`#${suffix}tag`,
					`#!${suffix}global`,
				]);
				expect(tags).toContain(`#${suffix}tag`);

				await api.decks.setCmcOverride(reference(), talisman.card.id);
				await refreshDeck();
				expect(findCard('mainboard', 'Sol Talisman').useCmcOverride).toBe(true);
				await api.decks.unsetCmcOverride(reference(), talisman.card.id);
				await api.decks.setManaCostOverride(reference(), talisman.card.id);
				await api.decks.unsetManaCostOverride(reference(), talisman.card.id);
				await api.decks.setColorIdentityOverride(reference(), talisman.card.id, ['R']);
				await refreshDeck();
				expect(findCard('mainboard', 'Sol Talisman').colorIdentityOverride).toEqual(['R']);
				await api.decks.unsetColorIdentityOverride(reference(), talisman.card.id);
				await api.decks.setPrimaryTypeOverride(reference(), talisman.card.id);
				await refreshDeck();
				expect(findCard('mainboard', 'Sol Talisman').usePrimaryTypeOverride).toBe(true);
				await api.decks.unsetPrimaryTypeOverride(reference(), talisman.card.id);

				const currentSol = findCard('mainboard', 'Sol Ring');
				await api.decks.excludeColor(reference(), currentSol.card.uniqueCardId);
				await refreshDeck();
				expect(findCard('mainboard', 'Sol Ring').excludedFromColor).toBe(true);
				await api.decks.includeColor(reference(), currentSol.card.uniqueCardId);
				await refreshDeck();
				expect(findCard('mainboard', 'Sol Ring').excludedFromColor).toBe(false);

				const cheapest = await api.decks.useCheapestCard(reference(), currentSol.card.id);
				expect(cheapest.name).toBe('Sol Ring');
				await api.decks.useCheapest(reference());
				await api.decks.usePreferred(reference());
				await refreshDeck();

				const currentTalisman = findCard('mainboard', 'Sol Talisman');
				const moved = await api.decks.moveCard(reference(), 'mainboard', currentTalisman.card.id, 'sideboard', {
					quantity: 1,
				});
				expect(moved.destinationQuantity).toBe(1);
				await refreshDeck();
				const sideboardTalisman = findCard('sideboard', 'Sol Talisman');
				await api.decks.removeCard(reference(), 'sideboard', sideboardTalisman.card.id);
				await refreshDeck();
				expect(cards('sideboard').some(card => card.card.name === 'Sol Talisman')).toBe(false);
			}, 90_000);

			it('lists, updates, renames and deletes card tags', async () => {
				await refreshDeck();
				const talisman = findCard('mainboard', 'Sol Talisman');
				await api.decks.setCardTags(reference(), talisman.card.id, [`#${suffix}tag`, `#!${suffix}global`]);
				const page = await api.tags.list({ pageSize: 100 });
				const deckTag = page.data.find(tag => tag.name === `${suffix}tag`);
				const globalTag = page.data.find(tag => tag.name === `${suffix}global` && tag.deck === undefined);
				if (deckTag === undefined || globalTag === undefined) {
					throw new TypeError('expected the integration tags to be listed');
				}
				expect(deckTag.deckId).toBe(deckId);

				await api.tags.update(deckTag.id, { deckId, name: `${suffix}updated` });
				const updatedPage = await api.tags.list({ deckId, pageSize: 100 });
				expect(updatedPage.data.some(tag => tag.name === `${suffix}updated`)).toBe(true);

				const renamed = await api.tags.rename(`${suffix}updated`, `${suffix}renamed`);
				expect(renamed.renamedDeckTagCount).toBeGreaterThanOrEqual(1);
				const renamedPage = await api.tags.list({ deckId, pageSize: 100 });
				const renamedTag = renamedPage.data.find(tag => tag.name === `${suffix}renamed`);
				if (renamedTag === undefined) {
					throw new TypeError('expected the renamed tag');
				}
				const recentDeck = await api.tags.recentDeckTags(deckId, { pageSize: 10 });
				expect(recentDeck.data).toContain(`${suffix}renamed`);
				const recentCards = await api.tags.recentCardTags({ pageSize: 10 });
				expect(recentCards.data).toContain(`${suffix}global`);

				await api.tags.delete(renamedTag.id, { deckId, pageSize: 100 });
				await api.tags.delete(globalTag.id, { pageSize: 100 });
				await api.tags.deleteDeck(deckId);
			}, 60_000);

			it('likes, comments, replies and reacts, and allows co-authors to edit', async () => {
				const liked = await api.decks.like(publicId);
				expect(liked.likeCount).toBeGreaterThan(0);
				const unliked = await api.decks.unlike(publicId);
				expect(unliked.likeCount).toBeGreaterThanOrEqual(0);

				await api.decks.allowEditing(reference());
				await refreshDeck();
				expect(deck.authorsCanEdit).toBe(true);
				const authorRequests = await api.decks.authorRequests();
				expect(Array.isArray(authorRequests)).toBe(true);

				const comment = await api.decks.addComment(publicId, `phase 1 comment ${suffix}`);
				let replyId: string | undefined;
				try {
					const reply = await api.comments.reply(comment.id, `phase 1 reply ${suffix}`);
					replyId = reply.id;
					await api.comments.edit(comment.id, `phase 1 edited ${suffix}`);
					const likedComment = await api.comments.like(comment.id);
					expect(likedComment.likeCount).toBeGreaterThan(0);
					const unlikedComment = await api.comments.unlike(comment.id);
					expect(unlikedComment.likeCount).toBeGreaterThanOrEqual(0);
					const page = await api.deckList.comments(publicId, { pageSize: 10 });
					const listed = page.data.find(candidate => candidate.id === comment.id);
					expect(listed?.text).toBe(`phase 1 edited ${suffix}`);
					expect(listed?.replies?.some(replyComment => replyComment.id === reply.id)).toBe(true);
				} finally {
					if (replyId !== undefined) {
						await api.comments.delete(replyId, { remove: true });
					}
					await api.comments.delete(comment.id, { remove: true });
				}
			}, 60_000);

			it('deletes the deck', async () => {
				await api.decks.delete(deckId);
				isDeckDeleted = true;
				const overview = await api.decks.list();
				expect(overview.decks.some(candidate => candidate.id === deckId)).toBe(false);
			}, 30_000);
		});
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
