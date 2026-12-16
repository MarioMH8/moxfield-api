import { describe, expect, it } from 'bun:test';

import McpArgumentsParser from './arguments';

describe('MCP CLI arguments', () => {
	it('parses --auth-file in both forms', () => {
		expect(McpArgumentsParser.parse([])).toEqual({ authFile: undefined });
		expect(McpArgumentsParser.parse(['--auth-file', '/tmp/auth.json'])).toEqual({ authFile: '/tmp/auth.json' });
		expect(McpArgumentsParser.parse(['--auth-file=/tmp/auth.json'])).toEqual({ authFile: '/tmp/auth.json' });
	});

	it('rejects missing paths and unknown flags', () => {
		expect(() => McpArgumentsParser.parse(['--auth-file'])).toThrow('--auth-file needs a file path');
		expect(() => McpArgumentsParser.parse(['--auth-file'])).toThrow('--auth-file needs a file path');
		expect(() => McpArgumentsParser.parse(['--auth-file='])).toThrow('--auth-file needs a file path');
		expect(() => McpArgumentsParser.parse(['--other'])).toThrow('Unknown argument: --other');
	});
});
