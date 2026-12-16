#!/usr/bin/env node
import process from 'node:process';

import { serveStdio } from '@modelcontextprotocol/server/stdio';

import MoxfieldApi from '../src';
import McpServerFactory from './server';
import NodeTlsFetcher from './transport/node-tls.fetcher';

/**
 * Stdio entrypoint of the MCP server with the Cloudflare-capable transport.
 */
class McpCli {
	static async main(): Promise<number> {
		const transport = await NodeTlsFetcher.create();
		const api = new MoxfieldApi({ fetcher: transport.fetcher });
		const handle = serveStdio(() => McpServerFactory.create({ api }), {
			onerror: error => this.writeError(error),
		});

		let isStopping = false;
		const stop = (): void => {
			if (isStopping) {
				return;
			}
			isStopping = true;
			void handle
				.close()
				.then(async () => {
					await transport.close();
				})
				.catch((error: unknown) => this.writeError(error));
		};

		process.once('SIGINT', stop);
		process.once('SIGTERM', stop);
		process.stdin.once('end', stop);

		return 0;
	}

	static readonly writeError = (error: unknown): void => {
		const message = error instanceof Error ? error.message : String(error);
		process.stderr.write(`${message}\n`);
	};
}

try {
	process.exitCode = await McpCli.main();
} catch (error) {
	McpCli.writeError(error);
	process.exitCode = 1;
}
