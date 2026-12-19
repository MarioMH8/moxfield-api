import type MoxfieldApi from '@lib/moxfield-api';
import { McpServer } from '@modelcontextprotocol/server';

import McpTools from './tools';
import McpVersion from './version';

interface CreateMcpServerOptions {
	api: MoxfieldApi;
	hasAuth?: boolean | undefined;
}

/**
 * Builds the MCP server and registers the tools. The caller owns the transport
 * and the `MoxfieldApi` instance, so tests can connect it in memory and the CLI
 * can wire the Cloudflare-capable fetcher.
 */
class McpServerFactory {
	static create(options: CreateMcpServerOptions): McpServer {
		const server = new McpServer(
			{
				name: McpVersion.NAME,
				version: McpVersion.VERSION,
			},
			{ capabilities: { tools: {} } }
		);
		McpTools.register(server, options.api, options.hasAuth ?? false);

		return server;
	}
}

export default McpServerFactory;
export type { CreateMcpServerOptions };
