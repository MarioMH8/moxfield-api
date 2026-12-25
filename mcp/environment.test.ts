import { describe, expect, it } from 'bun:test';

import McpEnvironment from './environment';

describe('MCP environment', () => {
	it('uses conservative defaults', () => {
		const settings = McpEnvironment.parse({});

		expect(settings.minIntervalMs).toBe(250);
		expect(settings.maxConcurrency).toBe(2);
		expect(settings.tlsProfile).toBe('chrome_150');
		expect(settings.userAgent).toContain('Chrome/150');
		expect(settings.clientVersion).toBe('2026.12.11.2');
		expect(settings.proxyUrl).toBeUndefined();
		expect(McpEnvironment.throttle(settings)).toEqual({ maxConcurrency: 2, minIntervalMs: 250 });
	});

	it('reads overrides from the environment', () => {
		const settings = McpEnvironment.parse({
			MOXFIELD_CLIENT_VERSION: '2026.12.20.1',
			MOXFIELD_MAX_CONCURRENCY: '1',
			MOXFIELD_PROXY_URL: 'https://proxy.local:8080',
			MOXFIELD_RATE_LIMIT_MS: '0',
			MOXFIELD_TLS_PROFILE: 'chrome_131',
			MOXFIELD_USER_AGENT: 'Custom/1.0',
		});

		expect(settings).toEqual({
			clientVersion: '2026.12.20.1',
			maxConcurrency: 1,
			minIntervalMs: 0,
			proxyUrl: 'https://proxy.local:8080',
			tlsProfile: 'chrome_131',
			userAgent: 'Custom/1.0',
		});
	});

	it('rejects invalid numeric values', () => {
		expect(() => McpEnvironment.parse({ MOXFIELD_RATE_LIMIT_MS: '-1' })).toThrow(RangeError);
		expect(() => McpEnvironment.parse({ MOXFIELD_RATE_LIMIT_MS: 'abc' })).toThrow(RangeError);
		expect(() => McpEnvironment.parse({ MOXFIELD_MAX_CONCURRENCY: '0' })).toThrow(RangeError);
	});
});
