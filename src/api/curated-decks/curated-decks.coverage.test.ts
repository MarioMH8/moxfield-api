import {
	curatedDeckCreated,
	curatedDeckDecks,
	curatedDeckDetail,
	curatedDeckLists,
	curatedDecksByUser,
	curatedDeckViewer,
} from '@test/fixtures';
import { createStrictApi, requestedUrl, TEST_AUTH, without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import {
	CuratedDeckCreatedSchema,
	CuratedDeckDecksPageSchema,
	CuratedDeckDetailSchema,
	CuratedDeckEntrySchema,
	CuratedDeckListPageSchema,
	CuratedDeckSummarySchema,
	CuratedDeckViewerSchema,
} from '../../schemas/output';

const api = createStrictApi({ auth: TEST_AUTH }).curatedDecks;

describe('curated lists coverage on the strict entrypoint', () => {
	it('validates own and by-user pages, detail, decks and viewer', async () => {
		await api.list();
		await api.byUser('MoxfieldTester');
		const detail = await api.get(curatedDeckDetail.curatedDeckList.id);
		const decks = await api.decks(curatedDeckDetail.curatedDeckList.id);
		const viewer = await api.viewer(curatedDeckDetail.curatedDeckList.id);

		expect(requestedUrl(0).pathname).toBe('/v1/curated-decks');
		expect(requestedUrl(1).pathname).toBe('/v1/curated-decks/by-user/MoxfieldTester/all');
		expect(detail.createdByUser.userName).toBe('01M9SZTDVDFAPFQFK8XFS9A1');
		expect(decks.totalResults).toBe(curatedDeckDecks.decks.totalResults);
		expect(viewer).toEqual(curatedDeckViewer);
	});
});

describe('curated list schemas and fixtures', () => {
	it('parses every recorded fixture', () => {
		expect(CuratedDeckListPageSchema.safeParse(curatedDeckLists.curatedDeckLists).success).toBe(true);
		expect(CuratedDeckListPageSchema.safeParse(curatedDecksByUser.curatedDeckLists).success).toBe(true);
		expect(CuratedDeckSummarySchema.safeParse(curatedDeckLists.curatedDeckLists.data[0]).success).toBe(true);
		expect(CuratedDeckDetailSchema.safeParse(curatedDeckDetail.curatedDeckList).success).toBe(true);
		expect(CuratedDeckDecksPageSchema.safeParse(curatedDeckDecks.decks).success).toBe(true);
		expect(CuratedDeckEntrySchema.safeParse(curatedDeckDecks.decks.data[0]).success).toBe(true);
		expect(
			CuratedDeckEntrySchema.safeParse({ ...curatedDeckDecks.decks.data[0], folder: 'Sideboard' }).success
		).toBe(true);
		expect(CuratedDeckCreatedSchema.safeParse(curatedDeckCreated).success).toBe(true);
		expect(CuratedDeckViewerSchema.safeParse(curatedDeckViewer).success).toBe(true);
	});

	it('rejects missing and unknown fields', () => {
		expect(
			CuratedDeckSummarySchema.safeParse(without(curatedDeckLists.curatedDeckLists.data[0], 'id')).success
		).toBe(false);
		expect(
			CuratedDeckSummarySchema.safeParse({ ...curatedDeckLists.curatedDeckLists.data[0], extra: true }).success
		).toBe(false);
		expect(CuratedDeckViewerSchema.safeParse({ ...curatedDeckViewer, extra: true }).success).toBe(false);
		expect(CuratedDeckDetailSchema.safeParse(without(curatedDeckDetail.curatedDeckList, 'decks')).success).toBe(
			false
		);
	});
});
