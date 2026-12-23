import { setsUpcoming } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { SetType } from '../../schemas/output';

const UPCOMING_URL = `${BASE}/sets/upcoming`;

const api = createApi().sets;
const strict = createStrictApi().sets;

describe('SetsApi.upcoming', () => {
	it('builds the expected URL and parses the upcoming sets', async () => {
		const list: SetType[] = await api.upcoming();

		const url = requestedUrl(0);
		expect(url.href).toBe(UPCOMING_URL);
		expect(url.pathname).toBe('/sets/upcoming');
		expect(requests.at(0)?.method).toBe('GET');
		expect(list).toHaveLength(setsUpcoming.length);
		expect(list[0]?.abbreviation).toBe(setsUpcoming[0]?.abbreviation);
		expect(list[0]?.name).toBe(setsUpcoming[0]?.name);
		expect(list[0]?.releasedAt.toISOString()).toBe('2027-01-01T00:00:00.000Z');
		expect(list[0]?.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('validates the recorded fixture on the strict entrypoint', async () => {
		const list = await strict.upcoming();

		expect(list).toHaveLength(setsUpcoming.length);
		expect(list.map(entry => entry.abbreviation)).toEqual(setsUpcoming.map(entry => entry.abbreviation));
	});

	it('maps a 401 to UnauthenticatedMoxfieldError', async () => {
		network.use(http.get(UPCOMING_URL, () => new Response('unauthorized', { status: 401 })));

		const error = await captureError(() => api.upcoming());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
