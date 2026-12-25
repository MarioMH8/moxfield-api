import { anonymousStartup } from '@test/fixtures';
import network from '@test/setup';
import { BASE, captureError, createApi, createStrictApi, requestedUrl, requests } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { AnonymousStartupType } from '../../schemas/types';

const url = `${BASE}/v1/startup/anonymous`;
const api = createApi().startup;
const strict = createStrictApi().startup;

describe('StartupApi.anonymous', () => {
	it('reads the public bootstrap payload', async () => {
		const startup: AnonymousStartupType = await api.anonymous();

		expect(requestedUrl(0).href).toBe(url);
		expect(requests.at(0)?.method).toBe('GET');
		expect(startup.allLists.gameChangers).toEqual(anonymousStartup.allLists.gameChangers);
		expect(startup.commanderBrackets.rulesVersion).toBe(anonymousStartup.commanderBrackets.rulesVersion);
		expect(Object.keys(startup.allLists).toSorted((left, right) => left.localeCompare(right))).toEqual([
			'extraTurns',
			'gameChangers',
			'massLandDenial',
			'tutors',
		]);
	});

	it('validates the recorded fixture on strict', async () => {
		const startup = await strict.anonymous();

		expect(startup).toEqual(anonymousStartup);
	});

	it('maps a 401 to UnauthenticatedMoxfieldError', async () => {
		network.use(http.get(url, () => new Response('unauthorized', { status: 401 })));

		expect(await captureError(() => api.anonymous())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
