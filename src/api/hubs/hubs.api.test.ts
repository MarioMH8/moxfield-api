import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { hubs, hubsFilteredByCommander, hubsUnfiltered, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import JsonReader from '../../reader/json.reader';
import type { HubItemType, HubSearchType } from '../../schema';
import { HubItemSchema, HubSearchSchema } from '../../schema';
import HubsApi from './hubs.api';

const BASE = 'https://api2.moxfield.com';
const HUBS_URL = `${BASE}/v1/hubs`;

const api = new HubsApi(new JsonReader());

function requestedUrl(index: number): URL {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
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

/*
 *Overrides the default hubs handler when a test needs a different page.
 */
function serveHubs(body: unknown): void {
	network.use(
		http.get(HUBS_URL, ({ request }) => {
			requests.push(request);

			return Response.json(body);
		})
	);
}

describe('HubsApi.list', () => {
	it('builds the expected URL and parses the page', async () => {
		const page: HubSearchType = await api.list({ filter: 'Com', pageNumber: 1, pageSize: 3 });

		expect(requestedUrl(0).href).toBe('https://api2.moxfield.com/v1/hubs?filter=Com&pageNumber=1&pageSize=3');
		expect(requestedUrl(0).pathname).toBe('/v1/hubs');
		expect(page.pageNumber).toBe(1);
		expect(page.pageSize).toBe(3);
		expect(page.totalPages).toBe(3);
		expect(page.totalResults).toBe(9);
		expect(page.data.map(hub => hub.name)).toEqual(['Casual', 'cEDH', 'Combo']);
	});

	it('parses the hub items, including the numeric id and the dates', async () => {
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
		serveHubs(hubsFilteredByCommander);

		const page = await api.list({ filter: 'commander' });

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.get('filter')).toBe('commander');
		expect(page.totalResults).toBe(1);
		expect(page.data.map(hub => hub.name)).toEqual(['cEDH']);
	});

	it('allows an empty filter and does not send the parameter', async () => {
		serveHubs(hubsUnfiltered);

		const page = await api.list({ filter: '' });

		const parameters = requestedUrl(0).searchParams;
		expect(parameters.has('filter')).toBe(false);
		expect(page.data.map(hub => hub.name)).toEqual(['+1/+1 Counters', '-1/-1 Counters']);
	});

	it('does not send options that were not provided', async () => {
		await api.list();

		const url = requestedUrl(0).href;
		expect(url).toBe('https://api2.moxfield.com/v1/hubs');
		expect(requestedUrl(0).search).toBe('');
	});

	it('rejects an invalid page size without making a request', async () => {
		const error = await captureError(() => api.list({ pageSize: 0 }));

		expect(error).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});

	it('rejects an invalid page number without making a request', async () => {
		const error = await captureError(() => api.list({ pageNumber: 0 }));

		expect(error).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});
});

describe('hubs schemas', () => {
	it('parses a recorded hubs page', () => {
		const result = HubSearchSchema.safeParse(hubs);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: HubSearchType = result.data;
			expect(parsed.data[1]?.name).toBe('cEDH');
		}
	});

	it('parses a hub item', () => {
		const result = HubItemSchema.safeParse(hubs.data[1]);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: HubItemType = result.data;
			expect(parsed.id).toBe(122);
			expect(parsed.lastUpdatedAtUtc).toBeInstanceOf(Date);
		}
	});

	it('rejects a hub item missing a required field', () => {
		expect(HubItemSchema.safeParse(without(hubs.data[1], 'name')).success).toBe(false);
		expect(HubItemSchema.safeParse(without(hubs.data[1], 'id')).success).toBe(false);
		expect(HubItemSchema.safeParse(without(hubs.data[1], 'showsInDeckList')).success).toBe(false);
	});

	it('rejects a hubs page missing a required field', () => {
		expect(HubSearchSchema.safeParse(without(hubs, 'totalPages')).success).toBe(false);
		expect(HubSearchSchema.safeParse(without(hubs, 'data')).success).toBe(false);
	});
});
