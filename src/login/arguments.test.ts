import { describe, expect, it } from 'bun:test';

import LoginArgumentsParser, { DEFAULT_TIMEOUT_MS } from './arguments';

describe('parseLoginArguments', () => {
	it('defaults to the login command, the default timeout and no overrides', () => {
		expect(LoginArgumentsParser.parse([])).toEqual({
			browser: undefined,
			fresh: false,
			help: false,
			out: undefined,
			timeoutMs: DEFAULT_TIMEOUT_MS,
		});
	});

	it('reads the implicit login command and the overrides', () => {
		const parsed = LoginArgumentsParser.parse(['login', '--out', '/tmp/auth.json', '--timeout', '30']);

		expect(parsed.out).toBe('/tmp/auth.json');
		expect(parsed.timeoutMs).toBe(30_000);
	});

	it('reads the browser override', () => {
		expect(LoginArgumentsParser.parse(['--browser', '/opt/browser']).browser).toBe('/opt/browser');
	});

	it('reads the fresh flag', () => {
		expect(LoginArgumentsParser.parse(['--fresh']).fresh).toBe(true);
	});

	it('reports help', () => {
		expect(LoginArgumentsParser.parse(['--help']).help).toBe(true);
		expect(LoginArgumentsParser.parse(['-h']).help).toBe(true);
	});

	it('rejects an unknown command', () => {
		expect(() => LoginArgumentsParser.parse(['logout'])).toThrow('unknown command: logout');
	});

	it('rejects a timeout that is not a positive number of seconds', () => {
		expect(() => LoginArgumentsParser.parse(['--timeout', '0'])).toThrow('--timeout must be a positive number');
		expect(() => LoginArgumentsParser.parse(['--timeout', 'soon'])).toThrow('--timeout must be a positive number');
	});
});

describe('parseLoginArguments usage', () => {
	it('rejects extra positionals', () => {
		expect(() => LoginArgumentsParser.parse(['login', 'extra'])).toThrow('unexpected arguments: extra');
	});

	it('lets --help win over a broken flag', () => {
		expect(LoginArgumentsParser.parse(['--help', '--timeout', 'soon']).help).toBe(true);
	});

	it('caps the timeout', () => {
		expect(() => LoginArgumentsParser.parse(['--timeout', '7200'])).toThrow('at most 3600');
	});
});
