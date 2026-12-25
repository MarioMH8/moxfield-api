import { sets } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests, without } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { SetType } from '../../schemas/output';
import { SetSchema } from '../../schemas/output';

const SETS_URL = `${BASE}/sets`;

const api = createApi().sets;
const strict = createStrictApi().sets;

describe('SetsApi.list', () => {
	it('builds the expected URL and parses every set', async () => {
		const list: SetType[] = await api.list();

		const url = requestedUrl(0);
		expect(url.href).toBe(SETS_URL);
		expect(url.pathname).toBe('/sets');
		expect(requests.at(0)?.method).toBe('GET');
		expect(list).toHaveLength(sets.length);
		expect(list[0]?.abbreviation).toBe('yecl');
		expect(list[0]?.name).toBe('Alchemy: Lorwyn Eclipsed');
		expect(list[0]?.setType).toBe('alchemy');
		expect(list[0]?.cardCount).toBe(33);
		expect(list[0]?.isDigital).toBe(true);
		expect(list[0]?.releasedAt).toBeInstanceOf(Date);
		expect(list[0]?.lastUpdatedAtUtc).toBeInstanceOf(Date);
		expect(list.find(entry => entry.abbreviation === 'lea')?.releasedAt).toBeInstanceOf(Date);
	});

	it('validates the recorded fixture on the strict entrypoint', async () => {
		const list = await strict.list();

		expect(list).toHaveLength(sets.length);
		expect(list.find(entry => entry.abbreviation === 'mh1')?.name).toBe('Modern Horizons');
	});

	it('maps a 401 to UnauthenticatedMoxfieldError', async () => {
		network.use(http.get(SETS_URL, () => new Response('unauthorized', { status: 401 })));

		const error = await captureError(() => api.list());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('set schema', () => {
	it('parses a recorded set', () => {
		const result = SetSchema.safeParse(sets[0]);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: SetType = result.data;
			expect(parsed.abbreviation).toBe('yecl');
			expect(parsed.releasedAt).toBeInstanceOf(Date);
		}
	});

	it('rejects a set missing a required field, with an unknown field or an invalid set type', () => {
		expect(SetSchema.safeParse(without(sets[0], 'abbreviation')).success).toBe(false);
		expect(SetSchema.safeParse(without(sets[0], 'cardCount')).success).toBe(false);
		expect(SetSchema.safeParse({ ...sets[0], extra: true }).success).toBe(false);
		expect(SetSchema.safeParse({ ...sets[0], setType: 'bogus' }).success).toBe(false);
	});
});
