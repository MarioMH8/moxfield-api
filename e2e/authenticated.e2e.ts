import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import process from 'node:process';

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';

import type { BoardCardType, BoardTypeType, DeckListType, DeckOverviewType, DeckSummaryType } from '../src';
import BrowserHeaders from '../src/fetcher/browser-headers';
import StrictMoxfieldApi from '../src/moxfield-api.strict';
import createFetcher from './fetcher';

/*
 * The authenticated surface is opt-in: set `MOXFIELD_AUTH_FILE` to the JSON
 * session captured manually from browser DevTools (see DOCUMENTATION.md) and
 * run the integration suite. The rotated refresh token is written back, so
 * the file stays usable.
 */
const authFile = process.env['MOXFIELD_AUTH_FILE'];

function envString(name: string): string | undefined {
	const value = process.env[name]?.trim();

	return value === undefined || value === '' ? undefined : value;
}

function envInteger(name: string, fallback: number, minimum: number): number {
	const raw = process.env[name]?.trim();
	if (raw === undefined || raw === '') {
		return fallback;
	}
	const parsed = Number.parseInt(raw, 10);

	return Number.isNaN(parsed) || parsed < minimum ? fallback : parsed;
}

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
		headers: BrowserHeaders.defaults({
			clientVersion: envString('MOXFIELD_CLIENT_VERSION'),
			userAgent: envString('MOXFIELD_USER_AGENT'),
		}),
		throttle: {
			maxConcurrency: envInteger('MOXFIELD_MAX_CONCURRENCY', 1, 1),
			minIntervalMs: envInteger('MOXFIELD_RATE_LIMIT_MS', 250, 0),
		},
	});
}

async function bestEffort(run: () => Promise<unknown>): Promise<void> {
	try {
		await run();
	} catch {
		// Cleanup is best effort so a failure does not hide the test result.
	}
}

if (authFile === undefined) {
	it.skip('requires MOXFIELD_AUTH_FILE to run the authenticated e2e suite', () => {
		expect(authFile).toBeUndefined();
	});
} else {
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

	describe('phase 6 discovery (authenticated)', () => {
		let api: StrictMoxfieldApi;

		beforeAll(async () => {
			api = await createAuthenticatedApi();
		}, 20_000);

		it('reads tournaments, anonymous bootstrap and package views', async () => {
			const startup = await api.startup.anonymous();
			expect(Object.keys(startup.allLists).length).toBeGreaterThan(0);
			expect(startup.commanderBrackets.rulesVersion).toBeGreaterThan(0);

			const page = await api.tournaments.list({ format: 'modern', pageNumber: 1, pageSize: 3 });
			expect(page.data.length).toBeGreaterThan(0);
			const firstTournament = page.data[0];
			if (firstTournament === undefined) {
				throw new TypeError('expected at least one live tournament');
			}
			expect(firstTournament.when).toBeInstanceOf(Date);
			expect(firstTournament.id).toBeString();

			const detail = await api.tournaments.get(firstTournament.id);
			expect(detail.id).toBe(firstTournament.id);
			expect(Array.isArray(detail.decks)).toBe(true);

			const sfw = await api.packages.search('sfw', { pageNumber: 1, pageSize: 3 });
			expect(sfw.data.length).toBeGreaterThan(0);
			expect(sfw.data[0]?.format).toBe('package');
			const all = await api.packages.search('all', { pageNumber: 1, pageSize: 3 });
			expect(all.data.length).toBeGreaterThan(0);

			const dashboard = await api.packages.list();
			expect(Array.isArray(dashboard.owned)).toBe(true);
			expect(Array.isArray(dashboard.liked)).toBe(true);
			expect(Array.isArray(dashboard.pinnedPackageIds)).toBe(true);

			const views = await Promise.all([
				api.packages.search('liked', { pageSize: 1 }),
				api.packages.search('followed', { pageSize: 1 }),
				api.packages.search('bookmarked', { pageSize: 1 }),
				api.packages.search('personal', { pageSize: 1 }),
			]);
			for (const view of views) {
				expect(Array.isArray(view.data)).toBe(true);
			}
		}, 60_000);

		it('creates, pins, applies and deletes a package', async () => {
			const suffix = String(Date.now());
			const packageName = `moxfield-api [e2e] package ${suffix}`;
			let packageId: string | undefined;
			let deckId: string | undefined;
			try {
				await api.packages.create({
					description: 'phase 6 package',
					mainboard: '1 Sol Ring\n1 Arcane Signet',
					name: packageName,
					visibility: 'public',
				});
				const dashboard = await api.packages.list();
				const created = dashboard.owned.find(item => item.name === packageName);
				if (created === undefined) {
					throw new TypeError('expected the created package in packages.list()');
				}
				packageId = created.id;

				await api.packages.pin(created.id);
				const pinned = await api.packages.list();
				expect(pinned.pinnedPackageIds).toContain(created.id);
				await api.packages.reorderPins([created.id]);
				await api.packages.unpin(created.id);
				const unpinned = await api.packages.list();
				expect(unpinned.pinnedPackageIds).not.toContain(created.id);

				const createdDeck = await api.decks.create({
					format: 'commander',
					importText: '1 Sol Ring',
					name: `moxfield-api [e2e] package target ${suffix}`,
					visibility: 'private',
				});
				const deck = await api.deckList.findById(createdDeck.publicId);
				deckId = deck.id;
				await api.packages.apply(created.publicId, deck.publicId);
				const applied = await api.deckList.findById(deck.publicId);
				const cardNames = Object.values(applied.boards.mainboard?.cards ?? {}).map(card => card.card.name);
				expect(cardNames).toContain('Arcane Signet');
			} finally {
				if (deckId !== undefined) {
					const id = deckId;
					await bestEffort(() => api.decks.delete(id));
				}
				if (packageId !== undefined) {
					const id = packageId;
					await bestEffort(() => api.decks.delete(id));
				}
			}
		}, 90_000);
	});

	describe('curated lists (authenticated)', () => {
		let api: StrictMoxfieldApi;
		let username = '';

		beforeAll(async () => {
			api = await createAuthenticatedApi();
			const context = await api.account.startup();
			username = context.refresh.user_name;
		}, 20_000);

		it('creates, reads, updates, manages decks and deletes a curated list', async () => {
			const suffix = String(Date.now());
			const listName = `moxfield-api [e2e] curated ${suffix}`;
			let listId: string | undefined;
			try {
				const created = await api.curatedDecks.create({
					description: 'phase 7 curated list',
					name: listName,
					notes: 'e2e notes',
					visibility: 'public',
				});
				listId = created.id;
				expect(listId).toBeString();

				const page = await api.curatedDecks.list({ pageSize: 25 });
				expect(page.data.some(item => item.id === listId)).toBe(true);
				const byUser = await api.curatedDecks.byUser(username, {
					sortDirection: 'ascending',
					sortType: 'name',
				});
				expect(byUser.data.some(item => item.id === listId)).toBe(true);

				const detail = await api.curatedDecks.get(listId);
				expect(detail.name).toBe(listName);
				expect(detail.decks.data).toHaveLength(0);

				await api.curatedDecks.update(listId, {
					description: 'phase 7 updated',
					name: listName,
					notes: 'e2e notes updated',
					visibility: 'public',
				});
				const updated = await api.curatedDecks.get(listId);
				expect(updated.description).toBe('phase 7 updated');

				const decks = await api.decks.list();
				const deck = decks.decks[0];
				if (deck === undefined) {
					throw new TypeError('expected a live deck');
				}
				await api.curatedDecks.addDeck(listId, { deckId: deck.id, folder: 'Live' });
				const listedDecks = await api.curatedDecks.decks(listId, { pageSize: 5 });
				expect(listedDecks.data.some(entry => entry.deck.id === deck.id)).toBe(true);
				expect(listedDecks.data.find(entry => entry.deck.id === deck.id)?.folder).toBe('Live');
				await api.curatedDecks.removeDeck(listId, deck.id);
				const afterRemove = await api.curatedDecks.decks(listId, { pageSize: 5 });
				expect(afterRemove.data).toHaveLength(0);

				const viewer = await api.curatedDecks.viewer(listId);
				expect(typeof viewer.isLiked).toBe('boolean');
				expect(typeof viewer.isPinned).toBe('boolean');
			} finally {
				if (listId !== undefined) {
					const id = listId;
					await bestEffort(() => api.curatedDecks.delete(id));
				}
			}
		}, 120_000);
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
