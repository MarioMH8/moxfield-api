import { defineConfig } from 'tsdown';

/*
 * Four independent builds on purpose: a shared chunk would drag the zod schema
 * declarations into the declaration file of the entrypoint that has no zod, and
 * the MCP binary must stay out of every library entrypoint.
 */
export default defineConfig([
	{
		dts: true,
		entry: ['./src/moxfield-api.ts'],
		format: ['esm'],
		minify: false,
		sourcemap: false,
	},
	{
		dts: true,
		entry: ['./src/moxfield-api.strict.ts'],
		format: ['esm'],
		minify: false,
		sourcemap: false,
	},
	{
		dts: true,
		entry: ['./src/schemas.ts'],
		format: ['esm'],
		minify: false,
		sourcemap: false,
	},
	{
		dts: false,
		entry: { mcp: './mcp/cli.ts' },
		format: ['esm'],
		minify: false,
		sourcemap: false,
	},
]);
