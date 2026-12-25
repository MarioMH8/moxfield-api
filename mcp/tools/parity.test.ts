import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import type { McpServer } from '@modelcontextprotocol/server';
import { describe, expect, it } from 'bun:test';
import { z } from 'zod';

import MoxfieldApi from '../../src/moxfield-api';
import McpTools from './index';

interface RegisteredTool {
	callback: (input: unknown) => Promise<unknown>;
	name: string;
	schema: z.ZodType;
}

/*
 * Intentional exclusions from the method-to-tool parity rule. Keep this empty
 * unless a method is internal or deliberately covered through another tool;
 * document the reason next to any entry added here.
 */
const EXCLUSIONS = new Set<string>();

function sampleSchema(schema: z.ZodType): unknown {
	const definition = (schema as unknown as { def?: Record<string, unknown> }).def;
	switch (definition?.['type']) {
		case 'array': {
			return [];
		}
		case 'boolean': {
			return true;
		}
		case 'enum': {
			return Object.values((definition['entries'] ?? {}) as Record<string, unknown>)[0];
		}
		case 'instanceof': {
			return new Blob(['sample']);
		}
		case 'literal': {
			return (definition['values'] as undefined | unknown[])?.[0] ?? definition['value'];
		}
		case 'nullable': {
			return undefined;
		}
		case 'number': {
			return 1;
		}
		case 'object': {
			const shape = (
				typeof definition['shape'] === 'function'
					? (definition['shape'] as () => Record<string, z.ZodType>)()
					: definition['shape']
			) as Record<string, z.ZodType>;
			const out: Record<string, unknown> = {};
			for (const [key, value] of Object.entries(shape)) {
				const valueDefinition = (value as unknown as { def?: Record<string, unknown> }).def;
				if (valueDefinition?.['type'] === 'optional') {
					continue;
				}
				out[key] =
					key === 'contentBase64' ? 'c2FtcGxl' : key === 'filename' ? 'sample.txt' : sampleSchema(value);
			}

			return out;
		}
		case 'optional': {
			return undefined;
		}
		case 'record': {
			return {};
		}
		case 'string': {
			return 'sample';
		}
		case 'union': {
			const [firstOption] = definition['options'] as z.ZodType[];

			return firstOption === undefined ? undefined : sampleSchema(firstOption);
		}
		case 'unknown': {
			return {};
		}
		default: {
			return undefined;
		}
	}
}

function apiFiles(directory: string): string[] {
	const files: string[] = [];
	for (const entry of readdirSync(directory)) {
		const full = path.join(directory, entry);
		if (statSync(full).isDirectory()) {
			files.push(...apiFiles(full));
		} else if (entry.endsWith('.api.ts')) {
			files.push(full);
		}
	}

	return files;
}

function publicMethods(api: MoxfieldApi): Set<string> {
	const sourceDirectory = path.resolve(import.meta.dir, '../../src/api');
	const byClass = new Map<string, string[]>();
	for (const file of apiFiles(sourceDirectory)) {
		const source = readFileSync(file, 'utf8');
		const className = /class (?<className>\w+Api)\b/.exec(source)?.groups?.['className'];
		if (className === undefined) {
			continue;
		}
		const methods: string[] = [];
		for (const match of source.matchAll(/^\t(?!private\s)(?:async\s+)?(?<name>\w+)\(/gm)) {
			const name = match.groups?.['name'];
			if (name !== undefined && name !== 'constructor') {
				methods.push(name);
			}
		}
		byClass.set(className, methods);
	}

	const methods = new Set<string>();
	const namespaces = Object.keys(api) as (keyof MoxfieldApi)[];
	for (const namespace of namespaces) {
		const instance = (api as unknown as Record<string, { constructor?: { name?: string } }>)[namespace];
		const className = instance?.constructor?.name;
		if (className === undefined) {
			continue;
		}
		const classMethods = byClass.get(className) ?? [];
		for (const method of classMethods) {
			methods.add(`${namespace}.${method}`);
		}
	}

	return methods;
}

async function collectToolCalls(): Promise<{ calls: Map<string, Set<string>>; registered: string[] }> {
	const tools: RegisteredTool[] = [];
	const fakeServer = {
		registerTool(name: string, config: { inputSchema: z.ZodType }, callback: RegisteredTool['callback']) {
			tools.push({ callback, name, schema: config.inputSchema });

			return {};
		},
	} as unknown as McpServer;
	const calls = new Map<string, Set<string>>();
	let activeTool = '';
	const fakeApi = new Proxy(
		{},
		{
			get(_target, namespace) {
				if (typeof namespace === 'symbol') {
					return;
				}

				return new Proxy(
					{},
					{
						get(_namespaceTarget, method) {
							if (typeof method === 'symbol' || method === 'then') {
								return;
							}

							return () => {
								const recorded = calls.get(activeTool) ?? new Set<string>();
								recorded.add(`${namespace}.${method}`);
								calls.set(activeTool, recorded);
								if (namespace === 'decks' && method === 'list') {
									return Promise.resolve({
										decks: [
											{
												createdAtUtc: new Date(),
												createdByUser: {
													badges: [],
													displayName: 'sample',
													userName: 'sample',
												},
												id: 'sample',
												lastUpdatedAtUtc: new Date(),
												name: 'sample',
												publicId: 'sample',
												publicUrl: 'sample',
											},
										],
									});
								}

								return Promise.resolve({});
							};
						},
					}
				);
			},
		}
	) as unknown as MoxfieldApi;

	McpTools.register(fakeServer, fakeApi, true);
	for (const tool of tools) {
		calls.set(tool.name, new Set());
		activeTool = tool.name;
		try {
			// eslint-disable-next-line no-await-in-loop -- tools share the proxy recording context
			await tool.callback(sampleSchema(tool.schema) ?? {});
		} catch {
			/*
			 * Handlers may reject schema-generated placeholders after recording the
			 * API method they target; parity only cares which method was reached.
			 */
		}
	}

	return { calls, registered: tools.map(tool => tool.name) };
}

describe('MCP method/tool parity', () => {
	it('maps every public API method to a registered tool and vice versa', async () => {
		const api = new MoxfieldApi();
		const allMethods = publicMethods(api);
		const methods = [...allMethods]
			.filter(method => !EXCLUSIONS.has(method))
			.toSorted((left, right) => left.localeCompare(right));
		const { calls, registered } = await collectToolCalls();
		const mapped = new Set<string>();
		for (const set of calls.values()) {
			for (const method of set) {
				mapped.add(method);
			}
		}
		const methodsWithoutTool = methods.filter(method => !mapped.has(method));
		const toolsWithUnknownMethod = [...mapped]
			.filter(method => !allMethods.has(method) && !EXCLUSIONS.has(method))
			.toSorted((left, right) => left.localeCompare(right));

		expect(registered.length).toBeGreaterThan(0);
		expect(methodsWithoutTool).toEqual([]);
		expect(toolsWithUnknownMethod).toEqual([]);
	});
});
