import { describe, expect, it } from 'bun:test';

import { DEFAULT_TIMEOUT_MS, parseLoginArguments } from './arguments';

describe('parseLoginArguments', () => {
	it('defaults to the login command, the default timeout and no overrides', () => {
		expect(parseLoginArguments([])).toEqual({
			browser: undefined,
			fresh: false,
			help: false,
			out: undefined,
			timeoutMs: DEFAULT_TIMEOUT_MS,
		});
	});

	it('reads the implicit login command and the overrides', () => {
		const parsed = parseLoginArguments(['login', '--out', '/tmp/auth.json', '--timeout', '30']);

		expect(parsed.out).toBe('/tmp/auth.json');
		expect(parsed.timeoutMs).toBe(30_000);
	});

	it('reads the browser override', () => {
		expect(parseLoginArguments(['--browser', '/opt/browser']).browser).toBe('/opt/browser');
	});

	it('reads the fresh flag', () => {
		expect(parseLoginArguments(['--fresh']).fresh).toBe(true);
	});

	it('reports help', () => {
		expect(parseLoginArguments(['--help']).help).toBe(true);
		expect(parseLoginArguments(['-h']).help).toBe(true);
	});

	it('rejects an unknown command', () => {
		expect(() => parseLoginArguments(['logout'])).toThrow('unknown command: logout');
	});

	it('rejects a timeout that is not a positive number of seconds', () => {
		expect(() => parseLoginArguments(['--timeout', '0'])).toThrow('--timeout must be a positive number');
		expect(() => parseLoginArguments(['--timeout', 'soon'])).toThrow('--timeout must be a positive number');
	});
});

describe('parseLoginArguments usage', () => {
	it('rejects extra positionals', () => {
		expect(() => parseLoginArguments(['login', 'extra'])).toThrow('unexpected arguments: extra');
	});

	it('lets --help win over a broken flag', () => {
		expect(parseLoginArguments(['--help', '--timeout', 'soon']).help).toBe(true);
	});

	it('caps the timeout', () => {
		expect(() => parseLoginArguments(['--timeout', '7200'])).toThrow('at most 3600');
	});
});
