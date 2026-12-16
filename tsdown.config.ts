import { defineConfig } from 'tsdown';

/*
 * Three independent builds on purpose: a shared chunk would drag the zod schema
 * declarations into the declaration file of the entrypoint that has no zod, and
 * the login CLI must stay out of both.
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
		dts: false,
		entry: ['./src/login/cli.ts'],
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
