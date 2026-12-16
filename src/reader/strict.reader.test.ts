import { hubs } from '@test/fixtures';
import { captureError } from '@test/support';
import { describe, expect, it } from 'bun:test';

import type { FetcherType } from '../fetcher';
import StrictReader from './strict.reader';

function responseFetcher(body: BodyInit | undefined, init?: ResponseInit): FetcherType {
	return (() => Promise.resolve(new Response(body, init))) as unknown as FetcherType;
}

describe('StrictReader', () => {
	it('parses a JSON response against the contract schema', async () => {
		const reader = new StrictReader(responseFetcher(JSON.stringify(hubs)));
		const page = await reader.json('hubsList', 'https://example.com/hubs');

		expect(page.data.length).toBeGreaterThan(0);
		expect(page.totalResults).toBeGreaterThan(0);
	});

	it('rejects a JSON response that stops matching its schema, including unknown fields', async () => {
		const validReader = new StrictReader(responseFetcher(JSON.stringify(hubs)));
		const unknownReader = new StrictReader(responseFetcher(JSON.stringify({ ...hubs, unexpectedField: true })));
		const missingReader = new StrictReader(responseFetcher(JSON.stringify({})));

		expect(await validReader.json('hubsList', 'https://example.com/hubs')).toBeDefined();
		expect(await captureError(() => unknownReader.json('hubsList', 'https://example.com/hubs'))).toBeInstanceOf(
			Error
		);
		expect(await captureError(() => missingReader.json('hubsList', 'https://example.com/hubs'))).toBeInstanceOf(
			Error
		);
	});

	it('accepts an empty response on an empty contract', async () => {
		const reader = new StrictReader(responseFetcher(undefined, { status: 204 }));

		expect(await reader.empty('accountLogout', 'https://example.com/logout')).toBeUndefined();
	});

	it('returns the text body for a text contract', async () => {
		const reader = new StrictReader(responseFetcher('plain export text'));

		expect(await reader.text('https://example.com/export')).toBe('plain export text');
	});

	it('parses a value through the schema registry', () => {
		const reader = new StrictReader(responseFetcher(undefined));

		expect(reader.parse('hubsList', hubs).totalResults).toBe(hubs.totalResults);
	});

	it('validates inputs with the input contract registry', () => {
		const reader = new StrictReader(responseFetcher(undefined));

		expect(() => reader.validateInput('hubsList', { options: {} })).not.toThrow();
		expect(() => reader.validateInput('hubsList', { options: { extra: true } })).toThrow();
		expect(() => reader.validateInput('unknownContract', {})).toThrow('Unknown input contract: unknownContract');
	});
});
