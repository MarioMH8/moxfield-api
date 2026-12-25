import { readFileSync } from 'node:fs';

import MoxfieldApi from '@lib/moxfield-api';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { afterEach, describe, expect, it } from 'bun:test';

import McpServerFactory from './server';
import McpVersion from './version';

const openConnections: { client: Client; server: ReturnType<typeof McpServerFactory.create> }[] = [];

afterEach(async () => {
	const connections = [...openConnections];
	openConnections.length = 0;
	await Promise.all(
		connections.map(async connection => {
			await connection.client.close();
			await connection.server.close();
		})
	);
});

async function connectedClient(): Promise<{ client: Client; server: ReturnType<typeof McpServerFactory.create> }> {
	const server = McpServerFactory.create({ api: new MoxfieldApi() });
	const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
	const client = new Client({ name: 'moxfield-api-tests', version: '1.0.0' });

	await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
	const connection = { client, server };
	openConnections.push(connection);

	return connection;
}

describe('MCP server', () => {
	it('initializes with the package identity and lists the registered tools', async () => {
		const { client } = await connectedClient();

		expect(client.getServerVersion()).toEqual({ name: McpVersion.NAME, version: McpVersion.VERSION });
		expect(client.getServerCapabilities()?.tools).toBeDefined();

		const { tools } = await client.listTools();
		expect(tools.length).toBeGreaterThan(0);
	});

	it('reports the package version from package.json', () => {
		const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
			version: string;
		};

		expect(McpVersion.VERSION).toBe(packageJson.version);
	});
});
