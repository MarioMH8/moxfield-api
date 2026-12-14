import { describe, expect, it } from 'bun:test';

import { hubs } from '../../test/fixtures';
import StrictMoxfieldApi from '../moxfield-api.strict';
import MoxfieldApi from './index';

const HUBS_PAGE = {
	data: [],
	pageNumber: 1,
	pageSize: 10,
	totalPages: 0,
	totalResults: 0,
};

function recordingFetcher(calls: string[]): typeof fetch {
	return ((input: Request | string | URL) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		calls.push(url);

		return Promise.resolve(
			Response.json(HUBS_PAGE, {
				headers: { 'content-type': 'application/json' },
				status: 200,
			})
		);
	}) as typeof fetch;
}

describe('MoxfieldApi transport injection', () => {
	it('uses the injected fetcher for every API module', async () => {
		const calls: string[] = [];
		const api = new MoxfieldApi({ fetcher: recordingFetcher(calls) });

		const previous = await api.hubs.list();
		const current = await api.hubs.list();

		expect(previous.totalResults).toBe(0);
		expect(current.totalResults).toBe(0);
		expect(calls).toHaveLength(2);
		expect(calls[0]).toContain('/v1/hubs');
		expect(calls[1]).toContain('/v1/hubs');
	});

	it('keeps the default transport when no fetcher is provided', () => {
		const api = new MoxfieldApi();

		expect(api.hubs).toBeDefined();
		expect(api.deckList).toBeDefined();
	});
});

describe('MoxfieldApi auth option', () => {
	function headerRecordingFetcher(body: unknown, captured: Headers[]): typeof fetch {
		return ((_input: Request | string | URL, init?: RequestInit) => {
			captured.push(new Headers(init?.headers));

			return Promise.resolve(Response.json(body));
		}) as typeof fetch;
	}

	it('sends the session headers on every request', async () => {
		const captured: Headers[] = [];
		const api = new MoxfieldApi({
			auth: { accessToken: 'token', userId: 'APbWA' },
			fetcher: headerRecordingFetcher(HUBS_PAGE, captured),
		});

		await api.hubs.list();

		expect(captured[0]?.get('authorization')).toBe('Bearer token');
		expect(captured[0]?.get('x-session-user')).toBe('APbWA');
	});

	it('stays anonymous without the auth option', async () => {
		const captured: Headers[] = [];
		const api = new MoxfieldApi({ fetcher: headerRecordingFetcher(HUBS_PAGE, captured) });

		await api.hubs.list();

		expect(captured[0]?.has('authorization')).toBe(false);
		expect(captured[0]?.has('x-session-user')).toBe(false);
	});

	it('keeps the session on the strict entrypoint', async () => {
		const captured: Headers[] = [];
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: 'APbWA' },
			fetcher: headerRecordingFetcher(hubs, captured),
		});

		await api.hubs.list();

		expect(captured[0]?.get('authorization')).toBe('Bearer token');
		expect(captured[0]?.get('x-session-user')).toBe('APbWA');
	});
});
