import { describe, expect, it } from 'bun:test';

import McpArgumentsParser from './arguments';

describe('MCP CLI arguments', () => {
	it('parses --auth-file in both forms', () => {
		expect(McpArgumentsParser.parse([])).toEqual({ authFile: undefined, proxy: undefined });
		expect(McpArgumentsParser.parse(['--auth-file', '/tmp/auth.json'])).toEqual({
			authFile: '/tmp/auth.json',
			proxy: undefined,
		});
		expect(McpArgumentsParser.parse(['--auth-file=/tmp/auth.json'])).toEqual({
			authFile: '/tmp/auth.json',
			proxy: undefined,
		});
		expect(McpArgumentsParser.parse(['--proxy', 'socks5://127.0.0.1:1080'])).toEqual({
			authFile: undefined,
			proxy: 'socks5://127.0.0.1:1080',
		});
		expect(McpArgumentsParser.parse(['--proxy=https://proxy.local:8080'])).toEqual({
			authFile: undefined,
			proxy: 'https://proxy.local:8080',
		});
	});

	it('rejects missing paths and unknown flags', () => {
		expect(() => McpArgumentsParser.parse(['--auth-file'])).toThrow('--auth-file needs a file path');
		expect(() => McpArgumentsParser.parse(['--auth-file'])).toThrow('--auth-file needs a file path');
		expect(() => McpArgumentsParser.parse(['--auth-file='])).toThrow('--auth-file needs a file path');
		expect(() => McpArgumentsParser.parse(['--proxy'])).toThrow('--proxy needs a URL');
		expect(() => McpArgumentsParser.parse(['--proxy='])).toThrow('--proxy needs a URL');
		expect(() => McpArgumentsParser.parse(['--other'])).toThrow('Unknown argument: --other');
	});
});
