import type { McpServer } from '@modelcontextprotocol/server';

import type MoxfieldApi from '../../src';

interface ToolRegistrar {
	register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void;
}

/**
 * Registers every MCP tool domain on the server.
 */
class McpTools {
	private static readonly registrars: ToolRegistrar[] = [];

	static register(server: McpServer, api: MoxfieldApi, hasAuth = false): void {
		for (const registrar of this.registrars) {
			registrar.register(server, api, hasAuth);
		}
	}
}

export default McpTools;
