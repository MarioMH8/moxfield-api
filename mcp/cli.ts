#!/usr/bin/env node
import process from 'node:process';

import { serveStdio } from '@modelcontextprotocol/server/stdio';

import MoxfieldApi from '../src';
import McpServerFactory from './server';

/**
 * Stdio entrypoint of the MCP server.
 */
class McpCli {
	static main(): number {
		const api = new MoxfieldApi();
		serveStdio(() => McpServerFactory.create({ api }), { onerror: error => this.writeError(error) });

		return 0;
	}

	static readonly writeError = (error: unknown): void => {
		const message = error instanceof Error ? error.message : String(error);
		process.stderr.write(`${message}\n`);
	};
}

try {
	process.exitCode = McpCli.main();
} catch (error) {
	McpCli.writeError(error);
	process.exitCode = 1;
}
