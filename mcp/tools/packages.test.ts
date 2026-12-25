import { packageList, packages } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP package read tools', () => {
	it('registers search and list as read-only', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));

			for (const name of ['search_packages', 'list_packages']) {
				expect(byName.get(name)?.annotations?.readOnlyHint).toBe(true);
			}
		});
	});

	it('searches packages publicly with compact summaries, fields and full detail', async () => {
		await withMcpClient(async client => {
			const page = (await callToolJson(client, 'search_packages', {
				filter: 'combo',
				pageNumber: 1,
				pageSize: 2,
				view: 'sfw',
			})) as { data: Record<string, unknown>[]; totalResults: number };
			expect(page.totalResults).toBe(packages.totalResults);
			expect(page.data[0]?.['name']).toBe(packages.data[0]?.name);
			expect(page.data[0]?.['colorPercentages']).toBeUndefined();

			const picked = (await callToolJson(client, 'search_packages', {
				fields: ['id', 'name'],
				view: 'all',
			})) as { data: Record<string, unknown>[] };
			expect(Object.keys(picked.data[0] ?? {})).toEqual(['id', 'name']);

			const full = (await callToolJson(client, 'search_packages', {
				detail: 'full',
				view: 'sfw',
			})) as { data: Record<string, unknown>[] };
			expect(full.data[0]?.['colorPercentages']).toBeDefined();
		});
	});

	it('requires a session for private package views and lists', async () => {
		await withMcpClient(async client => {
			const privateSearch = await callToolText(client, 'search_packages', { view: 'personal' });
			expect(privateSearch.isError).toBe(true);
			expect(privateSearch.content).toContain('requires a Moxfield session');

			const list = await callToolText(client, 'list_packages', {});
			expect(list.isError).toBe(true);
			expect(list.content).toContain('requires a Moxfield session');
		});
	});

	it('lists owned and liked packages for an authenticated client', async () => {
		await withMcpClient(
			async client => {
				const list = (await callToolJson(client, 'list_packages', {})) as {
					liked: unknown[];
					owned: unknown[];
					pinnedPackageIds: string[];
				};
				expect(list).toEqual({ liked: [], owned: [], pinnedPackageIds: [] });

				const full = (await callToolJson(client, 'list_packages', { detail: 'full' })) as Record<
					string,
					unknown
				>;
				expect(full).toEqual(packageList);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('maps Moxfield errors and input validation to tool errors', async () => {
		network.use(
			http.get(`${BASE}/v1/packages/search-sfw`, () =>
				HttpResponse.json({ error: 'rate limited' }, { headers: { 'Retry-After': '0' }, status: 429 })
			)
		);
		await withMcpClient(async client => {
			const limited = await callToolText(client, 'search_packages', { view: 'sfw' });
			expect(limited.isError).toBe(true);
			expect(limited.content).toContain('status 429');

			const invalid = await callToolText(client, 'search_packages', { view: 'bogus' });
			expect(invalid.isError).toBe(true);
		});
	});
});
