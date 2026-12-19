import type { CallToolResult, McpServer, ToolAnnotations } from '@modelcontextprotocol/server';
import type { z } from 'zod';

import ToolResult from './result';

/**
 * Contract for one MCP tool. `inputSchema` is a zod object; `handler` returns
 * the value that becomes the text tool result (a string is returned verbatim,
 * anything else as compact JSON). Thrown errors become tool errors.
 */
interface ApiTool<Schema extends z.ZodType> {
	annotations?: ToolAnnotations;
	description: string;
	handler: (input: z.output<Schema>) => unknown;
	inputSchema: Schema;
	name: string;
	title?: string;
}

/**
 * Wraps SDK tool registration with the shared result/error handling and zod
 * input typing. Each domain class keeps its own tool definitions and delegates
 * the actual registration here.
 */
class ToolRegistrar {
	static register<Schema extends z.ZodType>(server: McpServer, tool: ApiTool<Schema>): void {
		const config = {
			...(tool.annotations !== undefined && { annotations: tool.annotations }),
			description: tool.description,
			inputSchema: tool.inputSchema,
			...(tool.title !== undefined && { title: tool.title }),
		};

		/*
		 * The SDK overload that takes a Standard Schema generic does not preserve
		 * the zod output type through our wrapper; the cast only bridges that
		 * third-party signature while `ApiTool<Schema>` keeps the handler typed.
		 */
		// eslint-disable-next-line typescript/no-deprecated -- the Standard Schema overload is the current one; the warning points at the legacy raw-shape overload
		const register = server.registerTool.bind(server) as unknown as (
			name: string,
			config: {
				annotations?: ToolAnnotations;
				description: string;
				inputSchema: Schema;
				title?: string;
			},
			callback: (input: z.output<Schema>) => Promise<CallToolResult>
		) => unknown;

		register(tool.name, config, async input => {
			try {
				return ToolResult.json(await tool.handler(input));
			} catch (error) {
				return ToolResult.error(error);
			}
		});
	}
}

export default ToolRegistrar;
export type { ApiTool };
