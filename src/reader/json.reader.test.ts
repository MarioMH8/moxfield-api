import { describe, expect, it } from 'bun:test';

import type { FetcherType } from '../fetcher';
import JsonReader from './json.reader';

function responseFetcher(body: BodyInit | undefined, init?: ResponseInit): FetcherType {
	return (() => Promise.resolve(new Response(body, init))) as unknown as FetcherType;
}

describe('JsonReader', () => {
	it('rebuilds date keys into Date while parsing JSON', async () => {
		const reader = new JsonReader(
			responseFetcher(
				JSON.stringify({
					createdAtUtc: '2024-01-02T03:04:05.000Z',
					nested: { lastUpdatedAtUtc: '2024-02-03T04:05:06.000Z' },
				})
			)
		);
		const result = (await reader.json('deckListFindById', 'https://example.com/deck')) as unknown as {
			createdAtUtc: Date;
			nested: { lastUpdatedAtUtc: Date };
		};

		expect(result.createdAtUtc).toBeInstanceOf(Date);
		expect(result.createdAtUtc.toISOString()).toBe('2024-01-02T03:04:05.000Z');
		expect(result.nested.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('revives dates with parse without walking the schema and keeps Date values intact', () => {
		const reader = new JsonReader(responseFetcher(undefined));
		const existing = new Date('2024-03-04T05:06:07.000Z');
		const result = reader.parse('hubsList', {
			alreadyDate: existing,
			createdAtUtc: '2024-01-02T03:04:05.000Z',
			items: [{ lastUpdatedAtUtc: '2024-02-03T04:05:06.000Z' }],
		}) as unknown as {
			alreadyDate: Date;
			createdAtUtc: Date;
			items: { lastUpdatedAtUtc: Date }[];
		};

		expect(result.createdAtUtc).toBeInstanceOf(Date);
		expect(result.alreadyDate).toBe(existing);
		expect(result.items[0]?.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('returns undefined for an empty response', async () => {
		const reader = new JsonReader(responseFetcher(undefined, { status: 204 }));

		expect(await reader.empty('accountLogout', 'https://example.com/logout')).toBeUndefined();
	});

	it('returns a text body verbatim', async () => {
		const reader = new JsonReader(responseFetcher('{"cards":[]}'));

		expect(await reader.text('https://example.com/export')).toBe('{"cards":[]}');
	});
});
