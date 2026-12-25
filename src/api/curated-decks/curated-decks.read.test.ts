import {
	curatedDeckDecks,
	curatedDeckDetail,
	curatedDeckLists,
	curatedDecksByUser,
	curatedDeckViewer,
} from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { NotFoundMoxfieldError, UnauthenticatedMoxfieldError } from '../../error';

const api = createApi({ auth: TEST_AUTH }).curatedDecks;
const strict = createStrictApi({ auth: TEST_AUTH }).curatedDecks;
const anonymous = createApi().curatedDecks;
const listId = curatedDeckDetail.curatedDeckList.id;

describe('CuratedDecksApi reads', () => {
	it('lists own curated lists with pagination and sort options', async () => {
		const page = await api.list({
			pageNumber: 1,
			pageSize: 5,
			sortDirection: 'ascending',
			sortType: 'name',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/curated-decks');
		expect(url.searchParams.get('pageNumber')).toBe('1');
		expect(url.searchParams.get('pageSize')).toBe('5');
		expect(url.searchParams.get('sortType')).toBe('name');
		expect(url.searchParams.get('sortDirection')).toBe('ascending');
		expect(requests.at(0)?.method).toBe('GET');
		expect(page.pageNumber).toBe(curatedDeckLists.curatedDeckLists.pageNumber);
		expect(page.data.map(item => item.id)).toEqual(curatedDeckLists.curatedDeckLists.data.map(item => item.id));
		expect(page.data[0]?.createdAtUtc).toBeInstanceOf(Date);
		expect(page.data[0]?.createdByUser.userName).toBe('01M9SZTDVDFAPFQFK8XFS9A1');
	});

	it('lists curated lists by user and validates every read on strict', async () => {
		const byUser = await strict.byUser('a/b', { pageSize: 5, sortType: 'name' });

		expect(requestedUrl(0).pathname).toBe('/v1/curated-decks/by-user/a%2Fb/all');
		expect(requestedUrl(0).searchParams.get('pageSize')).toBe('5');
		expect(byUser.data.map(item => item.id)).toEqual(curatedDecksByUser.curatedDeckLists.data.map(item => item.id));
		const own = await strict.list();
		expect(own.data).toHaveLength(curatedDeckLists.curatedDeckLists.data.length);
	});

	it('reads one list, its decks page and the viewer state', async () => {
		const detail = await api.get(listId);
		expect(requestedUrl(0).pathname).toBe(`/v1/curated-decks/${listId}`);
		expect(detail.id).toBe(curatedDeckDetail.curatedDeckList.id);
		expect(detail.name).toBe(curatedDeckDetail.curatedDeckList.name);
		expect(detail.createdAtUtc).toBeInstanceOf(Date);
		expect(detail.decks.data[0]?.createdAtUtc).toBeInstanceOf(Date);
		expect(detail.decks.data[0]?.deck.createdAtUtc).toBeInstanceOf(Date);

		const decks = await strict.decks(listId, { pageNumber: 1, pageSize: 5 });
		expect(requestedUrl(1).pathname).toBe(`/v1/curated-decks/${listId}/decks`);
		expect(decks.totalResults).toBe(curatedDeckDecks.decks.totalResults);
		expect(decks.data[0]?.deck.publicId).toBe(curatedDeckDecks.decks.data[0]?.deck.publicId);

		const viewer = await api.viewer(listId);
		expect(requestedUrl(2).pathname).toBe(`/v1/curated-decks/${listId}/viewer`);
		expect(viewer).toEqual(curatedDeckViewer);
		expect(await strict.viewer(listId)).toEqual(curatedDeckViewer);
	});

	it('rejects blank ids/usernames and invalid options before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.get(' ')),
			captureError(() => api.decks(' ')),
			captureError(() => api.viewer(' ')),
			captureError(() => api.byUser(' ')),
			captureError(() => api.list({ pageNumber: 0 })),
			captureError(() => strict.byUser('Moxfield', { pageSize: 101 })),
		]);
		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('requires a session for every read', async () => {
		const errors = await Promise.all([
			captureError(() => anonymous.list()),
			captureError(() => anonymous.byUser('Moxfield')),
			captureError(() => anonymous.get(listId)),
			captureError(() => anonymous.decks(listId)),
			captureError(() => anonymous.viewer(listId)),
		]);
		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('maps errors from Moxfield', async () => {
		network.use(
			http.get(`${BASE}/v1/curated-decks`, () => new Response('unauthorized', { status: 401 })),
			http.get(`${BASE}/v1/curated-decks/missing`, () => new Response('not found', { status: 404 }))
		);
		expect(await captureError(() => api.list())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => api.get('missing'))).toBeInstanceOf(NotFoundMoxfieldError);
	});
});
