import { defineConfig } from 'tsdown';

/*
 * Two independent builds on purpose: a shared chunk would drag the zod schema
 * declarations into the declaration file of the entrypoint that has no zod.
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
]);
