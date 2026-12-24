import { anonymousStartup } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP anonymous startup tools', () => {
	it('registers the bootstrap read as read-only', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const tool = tools.find(entry => entry.name === 'get_anonymous_startup');

			expect(tool?.annotations?.readOnlyHint).toBe(true);
		});
	});

	it('returns a compact summary by default and raw payload with fields or full detail', async () => {
		await withMcpClient(async client => {
			const summary = (await callToolJson(client, 'get_anonymous_startup', {})) as {
				allLists: Record<string, number>;
				commanderBrackets: { gameChangerCategoriesCount: number; rulesVersion: number };
			};
			expect(summary.allLists['gameChangers']).toBe(Object.keys(anonymousStartup.allLists.gameChangers).length);
			expect(summary.commanderBrackets.rulesVersion).toBe(anonymousStartup.commanderBrackets.rulesVersion);
			expect(summary.commanderBrackets.gameChangerCategoriesCount).toBe(
				Object.keys(anonymousStartup.commanderBrackets.gameChangerCategories).length
			);

			const picked = (await callToolJson(client, 'get_anonymous_startup', {
				fields: ['commanderBrackets'],
			})) as Record<string, unknown>;
			expect(Object.keys(picked)).toEqual(['commanderBrackets']);

			const full = (await callToolJson(client, 'get_anonymous_startup', {
				detail: 'full',
			})) as Record<string, unknown>;
			expect(full).toEqual(anonymousStartup);
		});
	});

	it('maps Moxfield errors to tool errors', async () => {
		network.use(
			http.get(`${BASE}/v1/startup/anonymous`, () =>
				HttpResponse.json({ error: 'rate limited' }, { headers: { 'Retry-After': '0' }, status: 429 })
			)
		);
		await withMcpClient(async client => {
			const limited = await callToolText(client, 'get_anonymous_startup', {});
			expect(limited.isError).toBe(true);
			expect(limited.content).toContain('status 429');
		});
	});
});
