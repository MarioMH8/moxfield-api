import { describe, expect, it } from 'bun:test';

import BrowserHeaders from './browser-headers';

describe('BrowserHeaders', () => {
	it('builds coherent default browser headers', () => {
		const headers = BrowserHeaders.defaults();

		expect(headers['User-Agent']).toBe(BrowserHeaders.USER_AGENT);
		expect(headers['User-Agent']).toContain('Chrome/150');
		expect(headers['x-moxfield-version']).toBe(BrowserHeaders.CLIENT_VERSION);
		expect(headers['Accept']).toBe('application/json, text/plain, */*');
		expect(headers['Accept-Language']).toBe('en-US,en;q=0.9');
		expect(headers['Origin']).toBe('https://moxfield.com');
		expect(headers['Referer']).toBe('https://moxfield.com/');
		expect(headers['Sec-Fetch-Site']).toBe('same-site');
		expect(headers['sec-ch-ua']).toContain('v="150"');
		expect(headers['sec-ch-ua-platform']).toBe('"macOS"');
	});

	it('keeps the browser hints in sync with custom user agents and versions', () => {
		const headers = BrowserHeaders.defaults({ clientVersion: '2026.12.20.1', userAgent: 'Chrome/131.0.0.0' });

		expect(headers['User-Agent']).toBe('Chrome/131.0.0.0');
		expect(headers['sec-ch-ua']).toContain('v="131"');
		expect(headers['x-moxfield-version']).toBe('2026.12.20.1');
	});

	it('merges headers case-insensitively and removes undefined entries', () => {
		expect(
			BrowserHeaders.merge(
				{ Accept: '*/*', 'User-Agent': 'base' },
				{ 'user-agent': 'override', 'x-moxfield-version': 'v1' },
				{ accept: undefined }
			)
		).toEqual({ 'user-agent': 'override', 'x-moxfield-version': 'v1' });
	});

	it('orders known browser headers first and appends unknown ones', () => {
		const headers = new Headers({
			accept: 'application/json',
			authorization: 'Bearer token',
			'user-agent': 'ua',
			'x-custom': '1',
			'x-moxfield-version': 'v1',
		});

		expect(BrowserHeaders.order(headers)).toEqual([
			'user-agent',
			'accept',
			'authorization',
			'x-moxfield-version',
			'x-custom',
		]);
	});
});
