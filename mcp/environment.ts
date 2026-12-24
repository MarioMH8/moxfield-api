import process from 'node:process';

import { MOXFIELD_CLIENT_VERSION, MOXFIELD_USER_AGENT } from '@lib/fetcher/browser-headers';
import type { MoxfieldThrottleOptions } from '@lib/moxfield-api';

type Environment = Record<string, string | undefined>;

interface McpRequestSettings {
	clientVersion: string;
	maxConcurrency: number;
	minIntervalMs: number;
	proxyUrl?: string | undefined;
	tlsProfile: string;
	userAgent: string;
}

/**
 * Reads the transport hardening options of the MCP server from the environment.
 * Defaults stay conservative so a normal session does not turn into a burst.
 */
class McpEnvironment {
	static readonly DEFAULT_MAX_CONCURRENCY = 2;
	static readonly DEFAULT_MIN_INTERVAL_MS = 250;
	static readonly DEFAULT_TLS_PROFILE = 'chrome_150';

	static parse(env: Environment = process.env): McpRequestSettings {
		return {
			clientVersion: this.nonEmpty(env['MOXFIELD_CLIENT_VERSION'], MOXFIELD_CLIENT_VERSION),
			maxConcurrency: this.positiveInteger(
				env['MOXFIELD_MAX_CONCURRENCY'],
				this.DEFAULT_MAX_CONCURRENCY,
				'MOXFIELD_MAX_CONCURRENCY'
			),
			minIntervalMs: this.nonNegativeInteger(
				env['MOXFIELD_RATE_LIMIT_MS'],
				this.DEFAULT_MIN_INTERVAL_MS,
				'MOXFIELD_RATE_LIMIT_MS'
			),
			proxyUrl: this.optionalString(env['MOXFIELD_PROXY_URL']),
			tlsProfile: this.nonEmpty(env['MOXFIELD_TLS_PROFILE'], this.DEFAULT_TLS_PROFILE),
			userAgent: this.nonEmpty(env['MOXFIELD_USER_AGENT'], MOXFIELD_USER_AGENT),
		};
	}

	static throttle(settings: McpRequestSettings): MoxfieldThrottleOptions {
		return {
			maxConcurrency: settings.maxConcurrency,
			minIntervalMs: settings.minIntervalMs,
		};
	}

	private static nonEmpty(value: string | undefined, fallback: string): string {
		const trimmed = value?.trim();

		return trimmed === undefined || trimmed === '' ? fallback : trimmed;
	}

	private static nonNegativeInteger(value: string | undefined, fallback: number, name: string): number {
		const trimmed = value?.trim();
		if (trimmed === undefined || trimmed === '') {
			return fallback;
		}
		const parsed = Number.parseInt(trimmed, 10);
		if (!Number.isSafeInteger(parsed) || parsed < 0 || String(parsed) !== trimmed) {
			throw new RangeError(`${name} must be a non-negative integer`);
		}

		return parsed;
	}

	private static optionalString(value: string | undefined): string | undefined {
		const trimmed = value?.trim();

		return trimmed === undefined || trimmed === '' ? undefined : trimmed;
	}

	private static positiveInteger(value: string | undefined, fallback: number, name: string): number {
		const parsed = this.nonNegativeInteger(value, fallback, name);
		if (parsed < 1) {
			throw new RangeError(`${name} must be a positive integer`);
		}

		return parsed;
	}
}

export default McpEnvironment;
export type { Environment, McpRequestSettings };
