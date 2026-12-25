import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import DeckReferenceSchema from '@lib/schemas/input/deck-reference/deck-reference.schema';
import PaginationOptionsSchema from '@lib/schemas/input/pagination/pagination-options.schema';
import BoardTypeSchema from '@lib/schemas/output/board-type/board-type.schema';
import ColorIdentitySchema from '@lib/schemas/output/color-identity/color-identity.schema';
import FinishSchema from '@lib/schemas/output/finish/finish.schema';
import VisibilitySchema from '@lib/schemas/output/visibility/visibility.schema';
import { withMcpClient } from '@test/mcp';
import { describe, expect, it } from 'bun:test';

import {
	boardTypeSchema,
	colorIdentitySchema,
	deckReferenceSchema,
	finishSchema,
	paginationFields,
	projectionFields,
	visibilitySchema,
} from './schemas';

function mcpSourceFiles(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
		const file = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			return mcpSourceFiles(file);
		}

		return entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') ? [file] : [];
	});
}

describe('MCP shared schemas', () => {
	it('re-exports the shared input and output schemas instead of redefining them', () => {
		expect(boardTypeSchema).toBe(BoardTypeSchema);
		expect(colorIdentitySchema).toBe(ColorIdentitySchema);
		expect(deckReferenceSchema).toBe(DeckReferenceSchema);
		expect(finishSchema).toBe(FinishSchema);
		expect(visibilitySchema).toBe(VisibilitySchema);
		expect(paginationFields).toBe(PaginationOptionsSchema.shape);
		expect(projectionFields.detail.description).toContain('raw payload');
	});

	it('exposes shared field descriptions in tool JSON schemas', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const properties = (name: string) =>
				(tools.find(tool => tool.name === name)?.inputSchema.properties ?? {}) as Record<
					string,
					{ description?: string; properties?: Record<string, { description?: string }> }
				>;

			expect(properties('lookup_card')['name']?.description).toBe('Exact card name.');
			expect(properties('lookup_card')['collectorNumber']?.description).toBe('Collector number inside the set.');
			expect(properties('add_card')['quantity']?.description).toBe('Copies to add, 1-99.');
			expect(properties('add_card')['deck']?.properties?.['id']?.description).toContain('Internal deck id');
			expect(properties('add_card')['deck']?.properties?.['id']?.description).toContain('never the publicId');
			expect(properties('add_card')['deck']?.properties?.['publicId']?.description).toContain(
				'never the internal id'
			);
			expect(properties('delete_deck')['internalId']?.description).toContain('never their `publicId`');
			expect(properties('get_deck_viewer')['publicId']?.description).toContain('never its internal `id`');
			expect(properties('get_deck')['idOrUrl']?.description).toContain('never the internal `id`');
			expect(properties('save_deck_boards')['boards']?.description).toContain('Decklist text keyed by board');
			expect(properties('search_decks_top')['limit']?.description).toContain('Total number of results');
		});
	});

	it('keeps MCP imports on the @lib alias and avoids duplicated enum definitions', () => {
		const root = path.join(import.meta.dir, '..');
		const files = [
			...mcpSourceFiles(root),
			path.join(root, 'cli.ts'),
			path.join(root, 'server.ts'),
			path.join(root, 'auth-file.ts'),
		];
		for (const file of files) {
			const source = readFileSync(file, 'utf8');
			expect(source, file).not.toMatch(/from ['"]\.\.?\/src/);
			expect(source, file).not.toMatch(/z\.enum\(\s*\[\s*['"](?:unlisted|private|nonFoil|attractions|W)['"]/);
			expect(source, file).not.toMatch(
				/const (?:boardTypeSchema|colorIdentitySchema|finishSchema|visibilitySchema|deckReferenceSchema) = z\./
			);
		}
	});
});
