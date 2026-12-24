#!/usr/bin/env node
import process from 'node:process';

import BrowserHeaders from '@lib/fetcher/browser-headers';
import MoxfieldApi from '@lib/moxfield-api';
import { serveStdio } from '@modelcontextprotocol/server/stdio';

import McpArgumentsParser from './arguments';
import AuthFile, { AuthFileManager } from './auth-file';
import McpEnvironment from './environment';
import McpServerFactory from './server';
import NodeTlsFetcher from './transport/node-tls.fetcher';

/**
 * Stdio entrypoint of the MCP server: parses `--auth-file`, loads the optional
 * session, wires the Cloudflare-capable transport and owns its shutdown.
 */
class McpCli {
	static async main(argv: readonly string[]): Promise<number> {
		const cliArguments = McpArgumentsParser.parse(argv);
		const authFile = AuthFile.resolvePath({ file: cliArguments.authFile });
		const authState = await AuthFile.load(authFile);
		const settings = McpEnvironment.parse(process.env);
		const proxyUrl = cliArguments.proxy ?? settings.proxyUrl;
		const transport = await NodeTlsFetcher.create({
			clientIdentifier: settings.tlsProfile,
			...(proxyUrl !== undefined && { proxyUrl }),
		});
		const auth =
			authState === undefined ? undefined : new AuthFileManager(authFile, authState).toMoxfieldAuthOptions();

		const api = new MoxfieldApi({
			...(auth !== undefined && { auth }),
			fetcher: transport.fetcher,
			headers: BrowserHeaders.defaults({
				clientVersion: settings.clientVersion,
				userAgent: settings.userAgent,
			}),
			throttle: McpEnvironment.throttle(settings),
		});
		const handle = serveStdio(() => McpServerFactory.create({ api, hasAuth: auth !== undefined }), {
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
	process.exitCode = await McpCli.main(process.argv.slice(2));
} catch (error) {
	McpCli.writeError(error);
	process.exitCode = 1;
}
