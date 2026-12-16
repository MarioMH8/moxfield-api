/**
 * @filename: lint-staged.config.js
 * @type {import('lint-staged').Configuration}
 */
const config = {
	'*': 'bun run lint:fix',
	/*
	 * The `e2e/` tree is opt-in (`bun run test:e2e`) and needs network access, so
	 * the pre-commit hook only runs the deterministic unit suite.
	 */
	'mcp/**/*.test.ts': 'bun run test',
	'src/**/*.test.ts': 'bun run test',
};

export default config;
