import { packageList, packages } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';

const api = createApi().packages;
const authApi = createApi({ auth: TEST_AUTH }).packages;
const strict = createStrictApi({ auth: TEST_AUTH }).packages;

describe('PackagesApi.search', () => {
	it('defaults to the public SFW search and maps q to deckName', async () => {
		const page = await api.search('sfw', {
			deckName: undefined,
			filter: 'combo',
			pageNumber: 2,
			pageSize: 5,
			q: 'Elenda',
			sort: 'mostLiked',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/packages/search-sfw');
		expect(url.searchParams.get('deckName')).toBe('Elenda');
		expect(url.searchParams.get('filter')).toBe('combo');
		expect(url.searchParams.get('pageNumber')).toBe('2');
		expect(url.searchParams.get('pageSize')).toBe('5');
		expect(url.searchParams.get('sortType')).toBe('likes');
		expect(url.searchParams.get('sortDirection')).toBe('descending');
		expect(requests.at(0)?.method).toBe('GET');
		expect(page.totalResults).toBe(packages.totalResults);
		expect(page.data).toHaveLength(packages.data.length);
		expect(page.data[0]?.name).toBe(packages.data[0]?.name);
		expect(page.data[0]?.createdAtUtc).toBeInstanceOf(Date);
	});

	it('maps every view to its endpoint and validates the fixture on strict', async () => {
		const cases = [
			['all', '/v1/packages/search'],
			['sfw', '/v1/packages/search-sfw'],
			['liked', '/v1/packages/liked/search'],
			['followed', '/v1/packages/followed/search'],
			['bookmarked', '/v1/packages/bookmarked/search'],
			['personal', '/v1/packages/personal/search'],
		] as const;
		await Promise.all(cases.map(([view]) => authApi.search(view)));
		const actualPaths = requests
			.map(request => new URL(request.url).pathname)
			.toSorted((left, right) => left.localeCompare(right));
		const expectedPaths = cases.map(([, path]) => path).toSorted((left, right) => left.localeCompare(right));
		expect(actualPaths).toEqual(expectedPaths);
		const validated = await strict.search('all');
		expect(validated.data[0]?.publicId).toBe(packages.data[0]?.publicId);
		expect(requestedUrl(cases.length).pathname).toBe('/v1/packages/search');
	});

	it('rejects private views without a session before sending', async () => {
		const errors = await Promise.all(
			(['liked', 'followed', 'bookmarked', 'personal'] as const).map(view => captureError(() => api.search(view)))
		);
		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('rejects invalid views and options before sending', async () => {
		expect(await captureError(() => api.search('bogus' as never))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.search('sfw', { pageNumber: 0 }))).toBeInstanceOf(TypeError);
		expect(await captureError(() => strict.search('sfw', { pageSize: 101 }))).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});

	it('maps a 401 to UnauthenticatedMoxfieldError', async () => {
		network.use(http.get(`${BASE}/v1/packages/search-sfw`, () => new Response('unauthorized', { status: 401 })));

		expect(await captureError(() => api.search('sfw'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('PackagesApi.list', () => {
	it('reads the authenticated package dashboard and validates it on strict', async () => {
		const list = await authApi.list();

		expect(requestedUrl(0).pathname).toBe('/v1/packages');
		expect(requests.at(0)?.method).toBe('GET');
		expect(list).toEqual(packageList);
		expect(await strict.list()).toEqual(packageList);
	});

	it('requires a session', async () => {
		expect(await captureError(() => api.list())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
