import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';

import McpServerFactory from '../mcp/server';
import type MoxfieldApi from '../src';
import { createApi } from './support';

interface ToolCallText {
	content: string;
	isError: boolean;
}

async function callToolText(
	client: Client,
	name: string,
	arguments_: Record<string, unknown> = {}
): Promise<ToolCallText> {
	const result = await client.callTool({ arguments: arguments_, name });
	const block = result.content[0];
	const content = block?.type === 'text' ? block.text : '';

	return { content, isError: result.isError === true };
}

async function callToolJson(client: Client, name: string, arguments_: Record<string, unknown> = {}): Promise<unknown> {
	const { content, isError } = await callToolText(client, name, arguments_);
	if (isError) {
		throw new Error(`tool ${name} failed: ${content}`);
	}

	return JSON.parse(content) as unknown;
}

async function withMcpClient<T>(
	run: (client: Client, api: MoxfieldApi) => Promise<T>,
	api: MoxfieldApi = createApi(),
	hasAuth = false
): Promise<T> {
	const server = McpServerFactory.create({ api, hasAuth });
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
	const client = new Client({ name: 'moxfield-api-tests', version: '1.0.0' });

	await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
	try {
		return await run(client, api);
	} finally {
		await client.close();
		await server.close();
	}
}

export { callToolJson, callToolText, withMcpClient };
export type { ToolCallText };
