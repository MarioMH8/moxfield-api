import { describe, expect, it } from 'bun:test';

import StrictMoxfieldApi from '../../moxfield-api.strict';

async function capture(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

describe('deck delete surface on the strict entrypoint', () => {
	it('drives delete and restore through the empty contract', async () => {
		const calls: string[] = [];
		const fetcher = ((input: Request | string | URL, init?: RequestInit) => {
			const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
			calls.push(`${init?.method ?? 'GET'} ${url.pathname}`);

			return Promise.resolve(new Response(undefined, { status: 204 }));
		}) as typeof fetch;
		const api = new StrictMoxfieldApi({ auth: { accessToken: 'token', userId: 'APbWA' }, fetcher });

		expect(await api.decks.delete('GoaeQ')).toBeUndefined();
		expect(await api.decks.restore('GoaeQ')).toBeUndefined();
		expect(calls).toEqual(['DELETE /v1/decks/GoaeQ', 'DELETE /decks/deleted/GoaeQ']);
	});

	it('rejects blank ids before touching the network', async () => {
		let isCalled = false;
		const fetcher = (() => {
			isCalled = true;

			return Promise.resolve(new Response(undefined, { status: 204 }));
		}) as unknown as typeof fetch;
		const api = new StrictMoxfieldApi({ auth: { accessToken: 'token', userId: 'APbWA' }, fetcher });

		const deleteError = await capture(() => api.decks.delete(' '));
		const restoreError = await capture(() => api.decks.restore(''));
		expect(deleteError).toBeInstanceOf(TypeError);
		expect(restoreError).toBeInstanceOf(TypeError);
		expect(isCalled).toBe(false);
	});
});
