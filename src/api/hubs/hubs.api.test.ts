import { afterAll, beforeEach, describe, expect, it } from 'bun:test';

import type { HubItemType, HubSearchType } from '../../schema';
import { HubItemSchema, HubSearchSchema } from '../../schema';
import hubsPayload from './fixtures/hubs.json';
import hubsFilterCommanderPayload from './fixtures/hubs-filter-commander.json';
import hubsUnfilteredPayload from './fixtures/hubs-unfiltered.json';

// eslint-disable-next-line unicorn/no-unnecessary-global-this
const originalFetch = globalThis.fetch;

const state = {
	nextResponse: (): Response => {
		throw new Error('unexpected request');
	},
	requestedUrls: [] as string[],
};

// eslint-disable-next-line unicorn/no-global-object-property-assignment
globalThis.fetch = ((input: RequestInfo | URL) => {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
	state.requestedUrls.push(url);

	return Promise.resolve(state.nextResponse());
}) as typeof fetch;

const { default: HubsApiClass } = await import('./hubs.api');

const api = new HubsApiClass();

function requestedUrl(index: number): string {
	const url = state.requestedUrls.at(index);
	if (url === undefined) {
		throw new TypeError(`expected a request URL at index ${String(index)}`);
	}

	return url;
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

function without(value: Record<string, unknown> | undefined, key: string): Record<string, unknown> {
	if (value === undefined) {
		throw new TypeError(`expected an object with a ${key} property`);
	}

	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

describe('HubsApi.list', () => {
	beforeEach(() => {
		state.requestedUrls.length = 0;
		state.nextResponse = () => {
			throw new Error('unexpected request');
		};
	});

	afterAll(() => {
		// eslint-disable-next-line unicorn/no-global-object-property-assignment
		globalThis.fetch = originalFetch;
	});

	it('builds the expected URL and parses the page', async () => {
		state.nextResponse = () => Response.json(hubsPayload);

		const page: HubSearchType = await api.list({ filter: 'Com', pageNumber: 1, pageSize: 3 });

		expect(requestedUrl(0)).toBe('https://api2.moxfield.com/v1/hubs?filter=Com&pageNumber=1&pageSize=3');
		expect(new URL(requestedUrl(0)).pathname).toBe('/v1/hubs');
		expect(page.pageNumber).toBe(1);
		expect(page.pageSize).toBe(3);
		expect(page.totalPages).toBe(3);
		expect(page.totalResults).toBe(9);
		expect(page.data.map(hub => hub.name)).toEqual(['Casual', 'cEDH', 'Combo']);
	});

	it('parses the hub items, including the numeric id and the dates', async () => {
		state.nextResponse = () => Response.json(hubsPayload);

		const page = await api.list({ filter: 'Com', pageSize: 3 });

		expect(page.data).toHaveLength(3);
		expect(page.data[0]?.id).toBe(4);
		expect(page.data[1]?.id).toBe(122);
		expect(page.data[1]?.description).toBe('This is a competitive Commander / EDH deck.');
		expect(page.data[1]?.showsInDeckList).toBe(false);
		expect(page.data[1]?.createdAtUtc).toBeInstanceOf(Date);
		expect(page.data[1]?.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('forwards the filter as a substring match', async () => {
		state.nextResponse = () => Response.json(hubsFilterCommanderPayload);

		const page = await api.list({ filter: 'commander' });

		const parameters = new URL(requestedUrl(0)).searchParams;
		expect(parameters.get('filter')).toBe('commander');
		expect(page.totalResults).toBe(1);
		expect(page.data.map(hub => hub.name)).toEqual(['cEDH']);
	});

	it('allows an empty filter and does not send the parameter', async () => {
		state.nextResponse = () => Response.json(hubsUnfilteredPayload);

		const page = await api.list({ filter: '' });

		const parameters = new URL(requestedUrl(0)).searchParams;
		expect(parameters.has('filter')).toBe(false);
		expect(page.data.map(hub => hub.name)).toEqual(['+1/+1 Counters', '-1/-1 Counters']);
	});

	it('does not send options that were not provided', async () => {
		state.nextResponse = () => Response.json(hubsUnfilteredPayload);

		await api.list();

		const url = requestedUrl(0);
		expect(url).toBe('https://api2.moxfield.com/v1/hubs');
		expect(new URL(url).search).toBe('');
	});

	it('rejects an invalid page size without making a request', async () => {
		const error = await captureError(() => api.list({ pageSize: 0 }));

		expect(error).toBeInstanceOf(Error);
		expect(state.requestedUrls).toHaveLength(0);
	});

	it('rejects an invalid page number without making a request', async () => {
		const error = await captureError(() => api.list({ pageNumber: 0 }));

		expect(error).toBeInstanceOf(Error);
		expect(state.requestedUrls).toHaveLength(0);
	});
});

describe('hubs schemas', () => {
	it('parses a recorded hubs page', () => {
		const result = HubSearchSchema.safeParse(hubsPayload);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: HubSearchType = result.data;
			expect(parsed.data[1]?.name).toBe('cEDH');
		}
	});

	it('parses a hub item', () => {
		const result = HubItemSchema.safeParse(hubsPayload.data[1]);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: HubItemType = result.data;
			expect(parsed.id).toBe(122);
			expect(parsed.lastUpdatedAtUtc).toBeInstanceOf(Date);
		}
	});

	it('rejects a hub item missing a required field', () => {
		expect(HubItemSchema.safeParse(without(hubsPayload.data[1], 'name')).success).toBe(false);
		expect(HubItemSchema.safeParse(without(hubsPayload.data[1], 'id')).success).toBe(false);
		expect(HubItemSchema.safeParse(without(hubsPayload.data[1], 'showsInDeckList')).success).toBe(false);
	});

	it('rejects a hubs page missing a required field', () => {
		expect(HubSearchSchema.safeParse(without(hubsPayload, 'totalPages')).success).toBe(false);
		expect(HubSearchSchema.safeParse(without(hubsPayload, 'data')).success).toBe(false);
	});
});
