import { Buffer } from 'node:buffer';

import { collectionDownloadText, collectionImport } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

describe('MCP collection import and download tools', () => {
	it('registers the collection import and download tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'import_deck_to_collection',
				'import_profile_to_collection',
				'import_file_to_collection',
				'download_collection',
			]) {
				expect(byName.has(name)).toBe(true);
			}
			expect(byName.get('download_collection')?.annotations?.readOnlyHint).toBe(true);
		});
	});

	it('imports a deck, a profile and a base64 file', async () => {
		await withMcpClient(
			async client => {
				const deck = (await callToolJson(client, 'import_deck_to_collection', {
					condition: 'nearMint',
					publicDeckId: 'deck-01-public',
					tradeBinderId: 'binder-1',
				})) as Record<string, unknown>;
				expect(deck['totalImportedCount']).toBe(collectionImport.totalImportedCount);

				const profile = (await callToolJson(client, 'import_profile_to_collection', {
					condition: 'slightlyPlayed',
					username: 'MoxfieldTester',
				})) as Record<string, unknown>;
				expect(profile['errors']).toEqual([]);

				const uploaded = (await callToolJson(client, 'import_file_to_collection', {
					contentBase64: Buffer.from('"Count","Name"\n1,"Sol Ring"\n').toString('base64'),
					filename: 'collection.csv',
					format: 'moxfield',
					game: 'paper',
					quantity: 1,
				})) as Record<string, unknown>;
				expect(uploaded['totalImportedCount']).toBe(collectionImport.totalImportedCount);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('downloads the collection text and guards every tool without a session', async () => {
		await withMcpClient(
			async client => {
				const download = await callToolText(client, 'download_collection', {});
				expect(download.isError).toBe(false);
				expect(download.content).toBe(collectionDownloadText);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);

		await withMcpClient(async client => {
			const calls = [
				callToolText(client, 'import_deck_to_collection', { publicDeckId: 'deck-01-public' }),
				callToolText(client, 'import_profile_to_collection', { username: 'MoxfieldTester' }),
				callToolText(client, 'import_file_to_collection', {
					contentBase64: Buffer.from('"Count","Name"\n1,"Sol Ring"\n').toString('base64'),
					filename: 'collection.csv',
				}),
				callToolText(client, 'download_collection', {}),
			];
			const denied = await Promise.all(calls);
			for (const response of denied) {
				expect(response.isError).toBe(true);
				expect(response.content).toContain('MOXFIELD_AUTH_FILE');
			}
		});
	});

	it('rejects invalid base64 and invalid input', async () => {
		await withMcpClient(
			async client => {
				const badBase64 = await callToolText(client, 'import_file_to_collection', {
					contentBase64: '***',
					filename: 'collection.csv',
				});
				expect(badBase64.isError).toBe(true);
				expect(badBase64.content).toContain('valid base64');

				const invalid = await callToolText(client, 'import_deck_to_collection', {
					condition: 'mintCondition',
					publicDeckId: 'deck-01-public',
				});
				expect(invalid.isError).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});
});
